import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_QUESTION_LENGTH = 500;
const GEMINI_MODEL = process.env.AI_MODEL || 'gemini-helium';

interface SourceMatch {
  title: string;
  reference: string;
  excerpt: string;
  route?: string;
}

async function lookupPublishedSources(question: string, fiqh: string): Promise<SourceMatch[]> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    return [];
  }

  const term = question
    .replace(/[%_,()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 4)
    .join(' ');
  if (!term) return [];

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  const results: SourceMatch[] = [];
  try {
    const safeTerm = encodeURIComponent(`*${term}*`);
    const safeFiqh = encodeURIComponent(fiqh || 'hanafi');
    const masailRes = await fetch(
      `${supabaseUrl}/rest/v1/masail?status=eq.published&fiqh=in.(${safeFiqh},all)&or=(question_en.ilike.${safeTerm},answer_en.ilike.${safeTerm})&limit=3`,
      { headers }
    );
    if (masailRes.ok) {
      const rows = (await masailRes.json()) as {
        question_en: string;
        answer_en: string;
        source_reference: string | null;
      }[];
      for (const r of rows) {
        results.push({
          title: r.question_en,
          reference: r.source_reference ?? 'Published Masail',
          excerpt: r.answer_en,
          route: '/masail',
        });
      }
    }
  } catch {
    // Fail safely to empty source list (triggers needs_scholar: true)
  }

  return results;
}

async function isAiServerEnabled(): Promise<boolean> {
  if (process.env.AI_ENABLED === 'true') return true;
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) return false;
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/app_settings?id=eq.1&select=ai_enabled`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    if (!res.ok) return false;
    const rows = (await res.json()) as { ai_enabled?: boolean }[];
    return rows[0]?.ai_enabled === true;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/ai', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      question?: unknown;
      language?: unknown;
      fiqh?: unknown;
    };

    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const language = body.language === 'ur' ? 'ur' : 'en';
    const fiqh = typeof body.fiqh === 'string' ? body.fiqh : 'hanafi';

    if (!question) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }
    if (question.length > MAX_QUESTION_LENGTH) {
      res.status(400).json({ error: `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.` });
      return;
    }

    const enabled = await isAiServerEnabled();
    if (!enabled) {
      res.status(503).json({
        error: 'AI Assistant is currently disabled until scholar-reviewed sources are published and enabled by an administrator.',
      });
      return;
    }

    const sources = await lookupPublishedSources(question, fiqh);
    if (sources.length === 0) {
      res.json({
        answer:
          language === 'ur'
            ? 'اس سوال کے لیے ابھی کوئی تصدیق شدہ شائع شدہ ماخذ موجود نہیں ہے، اس لیے خودکار فتویٰ یا جواب جاری نہیں کیا گیا۔ براہ کرم مستند عالمِ دین سے رجوع کریں۔'
            : 'No verified published source matched this question, so no automated ruling was generated. Please consult a qualified scholar.',
        sources: [],
        needs_scholar: true,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'AI service key is not configured on the server.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const contextBlock = sources
        .map((s, i) => `[${i + 1}] ${s.title} (${s.reference}): ${s.excerpt}`)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'You are the NoorWaqt Assistant. Answer strictly and concisely using ONLY the provided published scholar-reviewed sources. Never issue new fatwas, never invent Quran verses or hadith, and always cite the source reference. If the sources do not fully answer the question, direct the user to consult a qualified scholar.',
        input: `Language: ${language}\nFiqh: ${fiqh}\n\nPublished Sources:\n${contextBlock}\n\nUser Question: ${question}`,
        generation_config: {
          thinking_level: 'high',
        },
      });

      const answerText = (interaction.output_text ?? '').trim();

      if (!answerText) {
        res.json({
          answer:
            language === 'ur'
              ? 'مستند ماخذ سے واضح جواب نہیں بن سکا۔ براہ کرم عالمِ دین سے رجوع کریں۔'
              : 'Could not produce a verified answer from the matched sources. Please consult a qualified scholar.',
          sources: sources.map(({ title, reference, route }) => ({ title, reference, route })),
          needs_scholar: true,
        });
        return;
      }

      res.json({
        answer: answerText,
        sources: sources.map(({ title, reference, route }) => ({ title, reference, route })),
        needs_scholar: false,
      });
    } catch {
      res.status(502).json({
        error: 'The AI assistant could not process your request right now. Please try again later.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoorWaqt server running on http://localhost:${PORT}`);
  });
}

void startServer();

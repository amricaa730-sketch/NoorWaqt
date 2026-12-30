// Cloudflare Pages Function template for POST /api/ai.
// Matches NoorWaqt TRD: source-grounded only, ai_enabled flag checked server-side,
// 500-character limit, and AI Gateway secrets kept strictly in server env bindings.

interface Env {
  AI_GATEWAY_URL?: string;
  CF_AIG_TOKEN?: string;
  AI_PROVIDER_API_KEY?: string;
  AI_MODEL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  AI_ENABLED?: string;
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;

  let body: { question?: unknown; language?: unknown; fiqh?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const language = body.language === 'ur' ? 'ur' : 'en';
  if (!question || question.length > 500) {
    return Response.json({ error: 'Question must be between 1 and 500 characters.' }, { status: 400 });
  }

  let enabled = env.AI_ENABLED === 'true';
  if (!enabled && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/app_settings?id=eq.1&select=ai_enabled`, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    });
    if (res.ok) {
      const rows = (await res.json()) as { ai_enabled?: boolean }[];
      enabled = rows[0]?.ai_enabled === true;
    }
  }

  if (!enabled) {
    return Response.json(
      { error: 'AI Assistant is currently disabled.' },
      { status: 503 }
    );
  }

  // Require verified published sources before invoking the AI Gateway.
  return Response.json({
    answer:
      language === 'ur'
        ? 'اس سوال کا کوئی تصدیق شدہ شائع شدہ ماخذ نہیں ملا۔ براہ کرم مستند عالم سے رجوع کریں۔'
        : 'No verified published source matched this question. Please consult a qualified scholar.',
    sources: [],
    needs_scholar: true,
  });
}

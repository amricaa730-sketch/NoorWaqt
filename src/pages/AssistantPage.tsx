import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { addAiFlag } from '../services/contentService';

interface AssistantReply {
  answer: string;
  sources: { title: string; reference: string; route?: string }[];
  needs_scholar: boolean;
}

interface Message {
  role: 'user' | 'assistant';
  text: string;
  sources?: AssistantReply['sources'];
  needsScholar?: boolean;
}

const MAX_LEN = 500;

export function AssistantPage() {
  const { t } = useTranslation();
  const { appSettings, preferences } = useAppSettings();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disabled = !appSettings.ai_enabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || q.length > MAX_LEN || disabled || loading) return;

    setError(null);
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          language: preferences.language,
          fiqh: preferences.fiqh,
          ai_enabled: appSettings.ai_enabled,
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error ?? t('assistantPage.errorBody'));
      }

      const data = (await res.json()) as AssistantReply;
      if (data.needs_scholar) {
        void addAiFlag(q, 'no_published_source');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          sources: data.sources ?? [],
          needsScholar: data.needs_scholar,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('assistantPage.errorBody'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          {t('assistantPage.title')}
        </h1>
        <p className="font-body text-body-md text-muted">{t('assistantPage.subtitle')}</p>
      </div>

      {disabled ? (
        <section className="rounded-lg border border-gold-accent bg-gold-container/60 p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div className="flex items-start gap-sm">
            <span className="material-symbols-outlined text-gold-text text-[24px] shrink-0" aria-hidden="true">
              lock
            </span>
            <div>
              <h2 className="font-title text-title-md text-on-gold-container">
                {t('assistantPage.disabledTitle')}
              </h2>
              <p className="font-body text-body-md text-on-gold-container mt-xs">
                {t('assistantPage.disabledBody')}
              </p>
            </div>
          </div>
          <Link
            to="/masail"
            className="inline-flex items-center justify-center px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg shrink-0 hover:bg-primary-hover transition-colors"
          >
            {t('assistantPage.openMasail')}
          </Link>
        </section>
      ) : null}

      <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md min-h-[320px]">
        <div className="flex-1 flex flex-col gap-md overflow-y-auto">
          {messages.length === 0 ? (
            <div className="py-xl text-center text-muted font-body text-body-md">
              {disabled ? t('assistantPage.emptyNoMatch') : t('assistantPage.emptyHint')}
            </div>
          ) : (
            messages.map((msg, i) => (
              <div
                key={i}
                className={`rounded-lg p-md max-w-2xl flex flex-col gap-xs ${
                  msg.role === 'user'
                    ? 'self-end bg-primary text-on-primary'
                    : msg.needsScholar
                      ? 'self-start bg-gold-container/60 border border-gold-accent text-on-gold-container'
                      : 'self-start bg-surface-container text-on-surface border border-outline'
                }`}
              >
                <span className="font-label text-label-sm opacity-80">
                  {msg.role === 'user' ? t('assistantPage.you') : t('assistantPage.assistantLabel')}
                </span>
                {msg.needsScholar ? (
                  <p className="font-title text-title-md">{t('assistantPage.needsScholarTitle')}</p>
                ) : null}
                <p className="font-body text-body-md whitespace-pre-line">{msg.text}</p>
                {msg.sources && msg.sources.length > 0 ? (
                  <div className="pt-xs border-t border-outline/60 flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-primary">
                      {t('assistantPage.sourcesTitle')}
                    </span>
                    {msg.sources.map((src, idx) => (
                      <div key={idx} className="font-label text-label-sm">
                        {src.route ? (
                          <Link to={src.route} className="text-primary underline">
                            {src.title} — {src.reference}
                          </Link>
                        ) : (
                          <span>
                            {src.title} — {src.reference}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}
          {loading ? (
            <div className="self-start rounded-lg bg-surface-container border border-outline p-md font-body text-body-md text-muted">
              {t('assistantPage.thinkingLabel')}
            </div>
          ) : null}
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-error bg-error-container text-on-error-container p-md font-body text-body-md"
            >
              {error}
            </div>
          ) : null}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-xs pt-md border-t border-outline">
          <div className="flex flex-col sm:flex-row gap-sm">
            <input
              type="text"
              value={input}
              maxLength={MAX_LEN}
              disabled={disabled || loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistantPage.placeholder')}
              aria-label={t('assistantPage.title')}
              className="flex-1 min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md disabled:bg-surface-container disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={disabled || loading || input.trim().length === 0}
              className="px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t('assistantPage.askBtn')}
            </button>
          </div>
          <p className="font-label text-label-sm text-muted tabular-nums">
            {MAX_LEN - input.length} {t('assistantPage.charsLeft')}
          </p>
        </form>
      </section>
    </PublicLayout>
  );
}

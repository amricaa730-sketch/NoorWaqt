import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  enterUnconfiguredPreviewSession,
  signInAdminStep1,
  verifyAdminMfa,
} from '../../services/authService';

export function AdminLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaChallenge, setMfaChallenge] = useState<{ factorId: string; challengeId: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInAdminStep1(email, password);
      if (!res.ok) {
        setError(res.error ?? 'Authentication failed.');
        return;
      }
      if (res.requiresMfa && res.factorId && res.challengeId) {
        setMfaChallenge({ factorId: res.factorId, challengeId: res.challengeId });
        return;
      }
      navigate('/admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallenge) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await verifyAdminMfa(mfaChallenge.factorId, mfaChallenge.challengeId, totpCode);
      if (!res.ok) {
        setError(res.error ?? 'Invalid code.');
        return;
      }
      navigate('/admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocalPreview = async () => {
    const session = await enterUnconfiguredPreviewSession();
    if (session) navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-sanctuary-dark text-on-sanctuary-dark flex flex-col items-center justify-center p-md islamic-geo-pattern">
      <div className="w-full max-w-md bg-surface text-on-surface rounded-xl border border-outline shadow-xl p-lg lg:p-xl flex flex-col gap-lg">
        <div className="flex flex-col items-center text-center gap-xs">
          <span className="w-[48px] h-[48px] rounded-md bg-primary text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              shield
            </span>
          </span>
          <h1 className="font-headline text-headline-md text-on-surface mt-xs">
            {mfaChallenge ? t('admin.totpTitle') : t('admin.loginTitle')}
          </h1>
          <p className="font-body text-body-md text-muted">
            {mfaChallenge ? t('admin.totpSubtitle') : t('admin.loginSubtitle')}
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <aside className="rounded-md border border-gold-accent bg-gold-container/60 p-md text-body-md text-on-gold-container flex flex-col gap-sm">
            <p>{t('admin.previewNotice')}</p>
            <button
              type="button"
              onClick={() => void handleLocalPreview()}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
            >
              {t('admin.enterPreview')}
            </button>
          </aside>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-md border border-error bg-error-container text-on-error-container p-md font-body text-body-md"
          >
            {error}
          </div>
        ) : null}

        {mfaChallenge ? (
          <form onSubmit={(e) => void handleVerifyMfa(e)} className="flex flex-col gap-md">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-lg">{t('admin.totpCode')}</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-center text-title-lg tabular-nums tracking-[0.4em]"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60"
            >
              {t('admin.verify')}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleLogin(e)} className="flex flex-col gap-md">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-lg">{t('admin.email')}</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-lg">{t('admin.password')}</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60"
            >
              {t('admin.signIn')}
            </button>
          </form>
        )}

        <Link
          to="/"
          className="text-center font-label text-label-sm text-primary hover:underline min-h-[32px] inline-flex items-center justify-center"
        >
          ← {t('admin.publicSite')}
        </Link>
      </div>
    </div>
  );
}

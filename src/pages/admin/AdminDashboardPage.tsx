import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/StateBlocks';
import { CONTENT_TABLE_LABELS } from '../../data/placeholders';
import { useAppSettings } from '../../hooks/useAppSettings';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getActiveAdminSession, type AdminSession } from '../../services/authService';
import { getDashboardStats } from '../../services/contentService';
import { updateAppSettings } from '../../services/settingsService';
import type { AiFlag, ContentTableName } from '../../types/database';

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { appSettings, refreshAppSettings, preferences } = useAppSettings();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    totals: Record<ContentTableName, { total: number; draft: number; approved: number; published: number }>;
    pendingReviews: number;
    flaggedAiQueries: AiFlag[];
  } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await getActiveAdminSession();
      if (!s) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setSession(s);
      const data = await getDashboardStats();
      setStats(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleToggleFlag = async (key: 'ai_enabled' | 'inheritance_enabled', val: boolean) => {
    await updateAppSettings({ [key]: val });
    await refreshAppSettings();
  };

  const handleOffsetChange = async (offset: number) => {
    await updateAppSettings({ hijri_offset: offset });
    await refreshAppSettings();
  };

  const tableKeys = stats ? (Object.keys(stats.totals) as ContentTableName[]) : [];
  const totalPublished = tableKeys.reduce((acc, k) => acc + (stats?.totals[k].published ?? 0), 0);
  const totalAll = tableKeys.reduce((acc, k) => acc + (stats?.totals[k].total ?? 0), 0);

  return (
    <AdminLayout displayName={session?.displayName}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('admin.dashboard')}</h1>
          <p className="font-body text-body-md text-muted">{t('admin.portalSubtitle')}</p>
        </div>
        <Link
          to="/admin/content"
          className="inline-flex items-center justify-center gap-xs px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            fact_check
          </span>
          <span>{t('admin.contentReview')}</span>
        </Link>
      </div>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('admin.dashboard')} body={error} onRetry={() => void load()} />
      ) : stats ? (
        <>
          {/* Summary KPI Cards derived strictly from real store */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <div className="bg-surface rounded-lg border border-outline p-lg shadow-sm">
              <p className="font-label text-label-sm text-muted">{t('admin.totalRecords')}</p>
              <p className="font-display text-display-lg-mobile text-on-surface mt-xs tabular-nums">
                {totalAll}
              </p>
            </div>
            <div className="bg-surface rounded-lg border border-outline p-lg shadow-sm">
              <p className="font-label text-label-sm text-gold-text">{t('admin.pendingReview')}</p>
              <p className="font-display text-display-lg-mobile text-gold-text mt-xs tabular-nums">
                {stats.pendingReviews}
              </p>
            </div>
            <div className="bg-surface rounded-lg border border-outline p-lg shadow-sm">
              <p className="font-label text-label-sm text-primary">{t('admin.publishedCount')}</p>
              <p className="font-display text-display-lg-mobile text-primary mt-xs tabular-nums">
                {totalPublished}
              </p>
            </div>
            <div className="bg-surface rounded-lg border border-outline p-lg shadow-sm">
              <p className="font-label text-label-sm text-error">{t('admin.flaggedAi')}</p>
              <p className="font-display text-display-lg-mobile text-error mt-xs tabular-nums">
                {stats.flaggedAiQueries.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            {/* Content Table Counts */}
            <section className="lg:col-span-7 bg-surface rounded-lg border border-outline shadow-sm overflow-hidden">
              <div className="p-lg border-b border-outline">
                <h2 className="font-title text-title-lg text-on-surface">
                  {t('admin.contentReview')}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead className="bg-primary-container/60 text-on-primary-container font-label text-label-sm">
                    <tr>
                      <th className="py-sm px-md text-start">{t('admin.contentType')}</th>
                      <th className="py-sm px-sm text-start">{t('admin.statusDraft')}</th>
                      <th className="py-sm px-sm text-start">{t('admin.statusApproved')}</th>
                      <th className="py-sm px-sm text-start">{t('admin.statusPublished')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline font-body text-body-md tabular-nums">
                    {tableKeys.map((key) => (
                      <tr key={key}>
                        <td className="py-sm px-md font-semibold">
                          {preferences.language === 'ur'
                            ? CONTENT_TABLE_LABELS[key].ur
                            : CONTENT_TABLE_LABELS[key].en}
                        </td>
                        <td className="py-sm px-sm">{stats.totals[key].draft}</td>
                        <td className="py-sm px-sm">{stats.totals[key].approved}</td>
                        <td className="py-sm px-sm text-primary font-semibold">
                          {stats.totals[key].published}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Feature Flags */}
            <section className="lg:col-span-5 bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
              <h2 className="font-title text-title-lg text-on-surface">{t('admin.featureFlags')}</h2>

              <label className="flex items-center justify-between gap-md py-xs border-b border-outline">
                <span className="font-label text-label-lg text-on-surface">
                  {t('admin.aiEnabled')}
                </span>
                <input
                  type="checkbox"
                  checked={appSettings.ai_enabled}
                  onChange={(e) => void handleToggleFlag('ai_enabled', e.target.checked)}
                  className="h-5 w-5 rounded border-outline-strong text-primary"
                />
              </label>

              <label className="flex items-center justify-between gap-md py-xs border-b border-outline">
                <span className="font-label text-label-lg text-on-surface">
                  {t('admin.inheritanceEnabled')}
                </span>
                <input
                  type="checkbox"
                  checked={appSettings.inheritance_enabled}
                  onChange={(e) => void handleToggleFlag('inheritance_enabled', e.target.checked)}
                  className="h-5 w-5 rounded border-outline-strong text-primary"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-on-surface">
                  {t('admin.hijriOffset')}
                </span>
                <select
                  value={appSettings.hijri_offset}
                  onChange={(e) => void handleOffsetChange(Number(e.target.value))}
                  className="min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                >
                  {[-2, -1, 0, 1, 2].map((v) => (
                    <option key={v} value={v}>
                      {v > 0 ? `+${v}` : v}
                    </option>
                  ))}
                </select>
              </label>
            </section>
          </div>

          {/* Flagged AI Queries */}
          <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
            <h2 className="font-title text-title-lg text-on-surface">{t('admin.flaggedAi')}</h2>
            {stats.flaggedAiQueries.length === 0 ? (
              <p className="font-body text-body-md text-muted">{t('admin.noFlags')}</p>
            ) : (
              <ul className="divide-y divide-outline">
                {stats.flaggedAiQueries.map((flag) => (
                  <li key={flag.id} className="py-sm flex flex-col sm:flex-row sm:items-center justify-between gap-xs">
                    <span className="font-body text-body-md text-on-surface">{flag.question}</span>
                    <span className="font-label text-label-sm text-muted">
                      {flag.reason} • {new Date(flag.created_at).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </AdminLayout>
  );
}

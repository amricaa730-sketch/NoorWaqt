import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';

export function InheritancePage() {
  const { t } = useTranslation();
  const { appSettings } = useAppSettings();
  const enabled = appSettings.inheritance_enabled;

  return (
    <PublicLayout>
      <div>
        <p className="font-label text-label-sm text-gold-text">{t('inheritancePage.subtitle')}</p>
        <h1 className="font-headline text-headline-lg text-on-surface">
          {t('inheritancePage.title')}
        </h1>
      </div>

      {/* Prominent Disabled / Pending Verification Banner */}
      <section
        role="status"
        className="rounded-lg border border-gold-accent bg-gold-container/60 p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md"
      >
        <div className="flex items-start gap-sm">
          <span className="material-symbols-outlined text-gold-text text-[24px] shrink-0" aria-hidden="true">
            verified_user
          </span>
          <div>
            <h2 className="font-title text-title-md text-on-gold-container">
              {t('inheritancePage.disabledTitle')}
            </h2>
            <p className="font-body text-body-md text-on-gold-container mt-xs">
              {t('inheritancePage.disabledBody')}
            </p>
            {!enabled ? (
              <p className="font-label text-label-sm text-gold-text mt-xs">
                {t('inheritancePage.flagStatusDisabled')}
              </p>
            ) : null}
          </div>
        </div>
        <Link
          to="/masail"
          className="inline-flex items-center justify-center px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg shrink-0 hover:bg-primary-hover transition-colors"
        >
          {t('inheritancePage.askScholarBtn')}
        </Link>
      </section>

      {/* Disabled Form Layout (zero fabricated calculation output) */}
      <section
        aria-disabled={!enabled}
        className={`bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md ${
          !enabled ? 'opacity-65' : ''
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.estateLabel')}
            </span>
            <input
              type="number"
              disabled
              placeholder="0"
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface-container px-md py-sm text-body-md tabular-nums cursor-not-allowed"
            />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.spouseLabel')}
            </span>
            <select
              disabled
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface-container px-md py-sm text-body-md cursor-not-allowed"
            >
              <option>—</option>
            </select>
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.sonsLabel')}
            </span>
            <input
              type="number"
              disabled
              placeholder="0"
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface-container px-md py-sm text-body-md tabular-nums cursor-not-allowed"
            />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.daughtersLabel')}
            </span>
            <input
              type="number"
              disabled
              placeholder="0"
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface-container px-md py-sm text-body-md tabular-nums cursor-not-allowed"
            />
          </label>
          <label className="flex items-center gap-sm pt-md">
            <input type="checkbox" disabled className="h-5 w-5 rounded border-outline-strong" />
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.fatherLabel')}
            </span>
          </label>
          <label className="flex items-center gap-sm pt-md">
            <input type="checkbox" disabled className="h-5 w-5 rounded border-outline-strong" />
            <span className="font-label text-label-lg text-on-surface">
              {t('inheritancePage.motherLabel')}
            </span>
          </label>
        </div>

        <aside className="rounded-md bg-surface-container p-md text-body-md text-muted">
          {t('inheritancePage.unsupportedNotice')}
        </aside>
      </section>
    </PublicLayout>
  );
}

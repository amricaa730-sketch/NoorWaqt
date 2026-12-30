import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { getPublishedHajjSteps } from '../services/contentService';
import type { HajjStep } from '../types/database';

export function HajjUmrahPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [journey, setJourney] = useState<'umrah' | 'hajj'>('umrah');
  const [steps, setSteps] = useState<HajjStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.HAJJ_CHECKLIST, [])
  );

  const load = () => {
    setLoading(true);
    setError(null);
    getPublishedHajjSteps()
      .then(setSteps)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const activeSteps = steps.filter((s) => s.journey === journey);
  const doneCount = activeSteps.filter((s) => checked.includes(s.id)).length;

  const toggleStep = (id: string) => {
    setChecked((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeStorage(STORAGE_KEYS.HAJJ_CHECKLIST, next);
      return next;
    });
  };

  const clearCurrent = () => {
    const ids = new Set(activeSteps.map((s) => s.id));
    setChecked((prev) => {
      const next = prev.filter((id) => !ids.has(id));
      writeStorage(STORAGE_KEYS.HAJJ_CHECKLIST, next);
      return next;
    });
  };

  return (
    <PublicLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('hajjPage.title')}</h1>
          <p className="font-body text-body-md text-muted">{t('hajjPage.subtitle')}</p>
        </div>
        <div className="flex items-center gap-xs">
          <button
            type="button"
            onClick={() => setJourney('umrah')}
            className={`px-lg py-sm min-h-[44px] rounded-md border font-label text-label-lg ${
              journey === 'umrah'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline'
            }`}
          >
            {t('hajjPage.umrahTab')}
          </button>
          <button
            type="button"
            onClick={() => setJourney('hajj')}
            className={`px-lg py-sm min-h-[44px] rounded-md border font-label text-label-lg ${
              journey === 'hajj'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline'
            }`}
          >
            {t('hajjPage.hajjTab')}
          </button>
        </div>
      </div>

      {activeSteps.length > 0 ? (
        <div className="flex items-center justify-between gap-sm bg-surface rounded-lg border border-outline p-md">
          <p className="font-label text-label-lg text-primary tabular-nums">
            {doneCount} / {activeSteps.length} {t('hajjPage.completed')}
          </p>
          <button
            type="button"
            onClick={clearCurrent}
            className="font-label text-label-sm text-muted underline min-h-[36px]"
          >
            {t('hajjPage.clearChecklist')}
          </button>
        </div>
      ) : null}

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('hajjPage.title')} body={error} onRetry={load} />
      ) : activeSteps.length === 0 ? (
        <EmptyState icon="mosque" title={t('hajjPage.title')} body={t('hajjPage.emptySteps')} />
      ) : (
        <div className="flex flex-col gap-sm">
          {activeSteps.map((step) => {
            const isDone = checked.includes(step.id);
            return (
              <article
                key={step.id}
                className={`bg-surface rounded-lg border p-lg shadow-sm flex items-start gap-md transition-colors ${
                  isDone ? 'border-primary bg-primary-container/30' : 'border-outline'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isDone}
                  aria-label={preferences.language === 'ur' ? step.title_ur : step.title_en}
                  onClick={() => toggleStep(step.id)}
                  className={`mt-xs w-[28px] h-[28px] rounded-sm border shrink-0 flex items-center justify-center ${
                    isDone
                      ? 'bg-primary border-primary text-on-primary'
                      : 'bg-surface border-outline-strong text-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check
                  </span>
                </button>
                <div className="flex-1 flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <h2 className="font-title text-title-md text-on-surface">
                      {step.step_order}.{' '}
                      {preferences.language === 'ur' ? step.title_ur : step.title_en}
                    </h2>
                    <ScholarBadge record={step} />
                  </div>
                  <p className="font-body text-body-md text-muted">
                    {preferences.language === 'ur' ? step.body_ur : step.body_en}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PublicLayout>
  );
}

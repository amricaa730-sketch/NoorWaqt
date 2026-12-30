import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { getPublishedMasail } from '../services/contentService';
import type { FiqhType, Masail } from '../types/database';

const FIQH_TABS: (FiqhType | 'all')[] = [
  'hanafi',
  'shafii',
  'maliki',
  'hanbali',
  'jafari',
  'ahl_e_hadith',
  'all',
];

export function MasailPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [selectedFiqh, setSelectedFiqh] = useState<FiqhType | 'all'>(preferences.fiqh);
  const [topic, setTopic] = useState('');
  const [rows, setRows] = useState<Masail[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    getPublishedMasail(selectedFiqh, topic)
      .then(setRows)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [selectedFiqh, topic]);

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('masailPage.title')}</h1>
        <p className="font-body text-body-md text-muted">{t('masailPage.subtitle')}</p>
      </div>

      <section className="flex flex-col gap-sm">
        <div className="flex flex-wrap items-center gap-xs">
          {FIQH_TABS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSelectedFiqh(f)}
              className={`px-md py-xs min-h-[40px] rounded-full font-label text-label-sm border ${
                selectedFiqh === f
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline text-on-surface hover:border-gold-accent'
              }`}
            >
              {t(`fiqh.${f}`)}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={t('masailPage.allTopics')}
          aria-label={t('masailPage.allTopics')}
          className="w-full sm:max-w-sm min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md"
        />
      </section>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('masailPage.title')} body={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="gavel"
          title={t('masailPage.emptyTitle')}
          body={t('masailPage.emptyBody', { fiqh: t(`fiqh.${selectedFiqh}`) })}
        />
      ) : (
        <div className="flex flex-col gap-md">
          {rows.map((item) => {
            const expanded = openId === item.id;
            return (
              <article
                key={item.id}
                className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-gold-text">
                    {t(`fiqh.${item.fiqh}`)} • {item.topic}
                  </span>
                  <ScholarBadge record={item} />
                </div>
                <h2 className="font-title text-title-md text-on-surface">
                  {preferences.language === 'ur' ? item.question_ur : item.question_en}
                </h2>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenId(expanded ? null : item.id)}
                  className="self-start font-label text-label-sm text-primary underline min-h-[36px]"
                >
                  {expanded ? t('masailPage.hideAnswer') : t('masailPage.readAnswer')}
                </button>
                {expanded ? (
                  <div className="pt-sm border-t border-outline flex flex-col gap-xs">
                    <p className="font-body text-body-md text-on-surface whitespace-pre-line">
                      {preferences.language === 'ur' ? item.answer_ur : item.answer_en}
                    </p>
                    {item.source_reference ? (
                      <p className="font-label text-label-sm text-muted">
                        {t('hadithPage.source')}: {item.source_reference}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </PublicLayout>
  );
}

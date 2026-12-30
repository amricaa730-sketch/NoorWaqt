import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS } from '../lib/storage';
import { getSurahs } from '../services/contentService';
import type { QuranBookmark, Surah } from '../types/database';

export function QuranIndexPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookmark] = useState<QuranBookmark | null>(() =>
    readStorage<QuranBookmark | null>(STORAGE_KEYS.CONTINUE_READING, null)
  );

  const load = () => {
    setLoading(true);
    setError(null);
    getSurahs()
      .then(setSurahs)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = surahs.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.number) === q ||
      s.name_en.toLowerCase().includes(q) ||
      s.name_ur.includes(q) ||
      s.name_ar.includes(q)
    );
  });

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('quranPage.title')}</h1>
        <p className="font-body text-body-md text-muted">{t('quranPage.subtitle')}</p>
      </div>

      {bookmark ? (
        <section className="relative overflow-hidden rounded-lg bg-sanctuary-dark text-on-sanctuary-dark p-lg shadow-sm islamic-geo-pattern flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div>
            <p className="font-label text-label-sm text-gold-accent">{t('quranPage.continueTitle')}</p>
            <h2 className="font-headline text-headline-md text-on-sanctuary-dark mt-xs">
              {bookmark.surahNameEn} ({bookmark.surahNumber})
            </h2>
            <p className="font-body text-body-md text-on-sanctuary-dark/80 tabular-nums">
              Ayah {bookmark.ayahNumber}
            </p>
          </div>
          <Link
            to={`/quran/${bookmark.surahNumber}`}
            className="inline-flex items-center justify-center gap-xs px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_stories
            </span>
            <span>{t('quranPage.resumeSurah')}</span>
          </Link>
        </section>
      ) : null}

      <label className="flex flex-col gap-xs">
        <span className="font-label text-label-lg text-on-surface">{t('quranPage.searchLabel')}</span>
        <div className="relative">
          <span
            className="material-symbols-outlined text-[20px] text-muted absolute start-md top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quranPage.searchPlaceholder')}
            className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface ps-[44px] pe-md py-sm text-body-md text-on-surface"
          />
        </div>
      </label>

      {loading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <ErrorState title={t('quranPage.title')} body={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="search_off"
          title={t('quranPage.emptySearch')}
          body={t('quranPage.searchPlaceholder')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-sm lg:gap-md">
          {filtered.map((s) => (
            <Link
              key={s.id}
              to={`/quran/${s.number}`}
              className="bg-surface rounded-lg border border-outline p-md shadow-sm flex items-center justify-between gap-md min-h-[76px] hover:border-gold-accent transition-colors"
            >
              <div className="flex items-center gap-md min-w-0">
                <span className="w-[40px] h-[40px] rounded-md bg-primary-container text-primary font-label text-label-lg flex items-center justify-center shrink-0 tabular-nums">
                  {s.number}
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate">
                    {preferences.language === 'ur' ? s.name_ur : s.name_en}
                  </p>
                  <p className="font-label text-label-sm text-muted tabular-nums">
                    {s.revelation_place === 'Makki' ? t('quranPage.makki') : t('quranPage.madani')} •{' '}
                    {s.ayah_count} {t('quranPage.ayahs')}
                  </p>
                </div>
              </div>
              <span className="font-arabic text-arabic-md text-primary shrink-0" lang="ar" dir="rtl">
                {s.name_ar}
              </span>
            </Link>
          ))}
        </div>
      )}
    </PublicLayout>
  );
}

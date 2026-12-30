import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { searchHadiths } from '../services/contentService';
import type { Hadith } from '../types/database';

export function HadithSearchPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [query, setQuery] = useState('');
  const [book, setBook] = useState('all');
  const [rows, setRows] = useState<Hadith[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    searchHadiths(query, book)
      .then(setRows)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [query, book]);

  const books = Array.from(new Set(rows.map((r) => r.book)));

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('hadithPage.title')}</h1>
        <p className="font-body text-body-md text-muted">{t('hadithPage.subtitle')}</p>
      </div>

      <section className="bg-surface rounded-lg border border-outline p-md shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-sm">
        <div className="sm:col-span-2 relative">
          <span
            className="material-symbols-outlined text-[20px] text-muted absolute start-md top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            aria-label={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('hadithPage.searchPlaceholder')}
            className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface ps-[44px] pe-md py-sm text-body-md"
          />
        </div>
        <select
          aria-label={t('hadithPage.allBooks')}
          value={book}
          onChange={(e) => setBook(e.target.value)}
          className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md"
        >
          <option value="all">{t('hadithPage.allBooks')}</option>
          {books.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </section>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('hadithPage.title')} body={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="library_books"
          title={t('hadithPage.emptyTitle')}
          body={t('hadithPage.emptyBody')}
        />
      ) : (
        <div className="flex flex-col gap-md">
          {rows.map((h) => (
            <article
              key={h.id}
              className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <span className="font-label text-label-sm text-primary">
                  {h.book} #{h.hadith_number}
                </span>
                <div className="flex items-center gap-xs">
                  {h.grade ? (
                    <span className="px-sm py-xs rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                      {h.grade}
                    </span>
                  ) : null}
                  <ScholarBadge record={h} />
                </div>
              </div>
              <p className="font-arabic text-arabic-md text-on-surface text-right" lang="ar" dir="rtl">
                {h.text_ar}
              </p>
              <p className="font-body text-body-md text-on-surface">
                {preferences.language === 'ur' ? h.text_ur : h.text_en}
              </p>
              <p className="font-label text-label-sm text-muted">
                {t('hadithPage.narrator')}: {h.narrator}
                {h.source_reference ? ` • ${t('hadithPage.source')}: ${h.source_reference}` : ''}
              </p>
            </article>
          ))}
        </div>
      )}
    </PublicLayout>
  );
}

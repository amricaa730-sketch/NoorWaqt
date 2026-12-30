import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { getPublishedDuas } from '../services/contentService';
import type { Dua } from '../types/database';

export function DuasPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [duas, setDuas] = useState<Dua[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [favourites, setFavourites] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.DUA_FAVOURITES, [])
  );

  const load = () => {
    setLoading(true);
    setError(null);
    getPublishedDuas()
      .then(setDuas)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const categories = Array.from(new Set(duas.map((d) => d.category)));

  const filtered = duas.filter((d) => {
    if (category === 'favourites') return favourites.includes(d.id);
    if (category === 'all') return true;
    return d.category === category;
  });

  const toggleFav = (id: string) => {
    setFavourites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeStorage(STORAGE_KEYS.DUA_FAVOURITES, next);
      return next;
    });
  };

  const handleCopy = async (dua: Dua) => {
    const text = `${dua.text_ar}\n${preferences.language === 'ur' ? dua.translation_ur : dua.translation_en}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dua.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('duasPage.title')}</h1>
        <p className="font-body text-body-md text-muted">{t('duasPage.subtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-xs">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`px-md py-xs min-h-[40px] rounded-full font-label text-label-sm border ${
            category === 'all'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface text-on-surface border-outline'
          }`}
        >
          {t('duasPage.all')}
        </button>
        <button
          type="button"
          onClick={() => setCategory('favourites')}
          className={`px-md py-xs min-h-[40px] rounded-full font-label text-label-sm border ${
            category === 'favourites'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface text-on-surface border-outline'
          }`}
        >
          {t('duasPage.favourites')} ({favourites.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-md py-xs min-h-[40px] rounded-full font-label text-label-sm border ${
              category === cat
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('duasPage.title')} body={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={category === 'favourites' ? 'favorite' : 'volunteer_activism'}
          title={category === 'favourites' ? t('duasPage.favourites') : t('duasPage.title')}
          body={
            category === 'favourites' ? t('duasPage.emptyFavourites') : t('duasPage.emptyPublished')
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {filtered.map((dua) => {
            const isFav = favourites.includes(dua.id);
            return (
              <article
                key={dua.id}
                className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md"
              >
                <div className="flex items-start justify-between gap-sm">
                  <div>
                    <p className="font-label text-label-sm text-gold-text">{dua.category}</p>
                    <h2 className="font-title text-title-md text-on-surface">
                      {preferences.language === 'ur' ? dua.title_ur : dua.title_en}
                    </h2>
                  </div>
                  <ScholarBadge record={dua} />
                </div>
                <p className="font-arabic text-arabic-md text-on-surface text-right" lang="ar" dir="rtl">
                  {dua.text_ar}
                </p>
                <p className="font-body text-body-md text-muted">
                  {preferences.language === 'ur' ? dua.translation_ur : dua.translation_en}
                </p>
                <div className="flex items-center justify-end gap-xs pt-xs border-t border-outline">
                  <button
                    type="button"
                    onClick={() => void handleCopy(dua)}
                    className="inline-flex items-center gap-xs px-sm py-xs min-h-[40px] rounded-md border border-outline text-on-surface font-label text-label-sm hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {copiedId === dua.id ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedId === dua.id ? t('copied') : t('copy')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFav(dua.id)}
                    aria-label={isFav ? t('duasPage.removeFavourite') : t('duasPage.addFavourite')}
                    className={`inline-flex items-center justify-center w-[40px] h-[40px] rounded-md border ${
                      isFav
                        ? 'border-gold-accent bg-gold-container text-gold-text'
                        : 'border-outline text-muted hover:text-gold-text'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] ${isFav ? 'icon-filled' : ''}`}
                      aria-hidden="true"
                    >
                      favorite
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PublicLayout>
  );
}

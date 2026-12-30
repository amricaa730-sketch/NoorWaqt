import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { getSurahAyahs } from '../services/contentService';
import type { Ayah, QuranBookmark, Surah } from '../types/database';

export function SurahReaderPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const { surah: surahParam } = useParams();
  const surahNumber = Number(surahParam);

  const [surah, setSurah] = useState<Surah | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState(1);
  const [bookmarked, setBookmarked] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const load = () => {
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      setSurah(null);
      setAyahs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    getSurahAyahs(surahNumber)
      .then((res) => {
        setSurah(res.surah);
        setAyahs(res.ayahs);
        if (res.surah) {
          const saved = readStorage<QuranBookmark | null>(STORAGE_KEYS.CONTINUE_READING, null);
          setBookmarked(saved?.surahNumber === res.surah.number);
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [surahNumber]);

  const handleToggleBookmark = () => {
    if (!surah) return;
    const bm: QuranBookmark = {
      surahNumber: surah.number,
      ayahNumber: ayahs[0]?.number ?? 1,
      surahNameEn: surah.name_en,
      surahNameAr: surah.name_ar,
      updatedAt: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.CONTINUE_READING, bm);
    setBookmarked(true);
  };

  const handlePlayAyah = (url: string | null) => {
    setAudioError(null);
    if (!url) {
      setAudioError(t('quranPage.audioUnavailable'));
      return;
    }
    setAudioUrl(url);
    window.setTimeout(() => {
      audioRef.current?.play().catch(() => {
        setAudioError(t('quranPage.audioError'));
      });
    }, 50);
  };

  return (
    <PublicLayout
      customMobileHeader={
        <header className="bg-surface border-b border-outline px-md py-sm flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <Link
              to="/quran"
              aria-label={t('quranPage.readerBack')}
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-outline bg-surface text-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <div className="min-w-0">
              <h1 className="font-title text-title-md text-on-surface truncate">
                {surah ? (preferences.language === 'ur' ? surah.name_ur : surah.name_en) : t('quranPage.title')}
              </h1>
              {surah ? (
                <p className="font-label text-label-sm text-muted tabular-nums">
                  {surah.revelation_place === 'Makki' ? t('quranPage.makki') : t('quranPage.madani')} •{' '}
                  {surah.ayah_count} {t('quranPage.ayahs')}
                </p>
              ) : null}
            </div>
          </div>
          {surah ? (
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={t('quranPage.bookmarkSurah')}
              className={`inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border shrink-0 ${
                bookmarked
                  ? 'border-gold-accent bg-gold-container text-gold-text'
                  : 'border-outline bg-surface text-muted'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${bookmarked ? 'icon-filled' : ''}`}
                aria-hidden="true"
              >
                bookmark
              </span>
            </button>
          ) : null}
        </header>
      }
    >
      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('quranPage.title')} body={error} onRetry={load} />
      ) : !surah ? (
        <EmptyState
          icon="menu_book"
          title={t('notFoundTitle')}
          body={t('quranPage.surahNotFound')}
          action={
            <Link
              to="/quran"
              className="inline-flex items-center px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg"
            >
              {t('quranPage.readerBack')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden lg:flex items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <Link
                to="/quran"
                aria-label={t('quranPage.readerBack')}
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-outline bg-surface text-on-surface hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_back
                </span>
              </Link>
              <div>
                <h1 className="font-headline text-headline-lg text-on-surface">
                  {surah.number}. {preferences.language === 'ur' ? surah.name_ur : surah.name_en}
                </h1>
                <p className="font-body text-body-md text-muted tabular-nums">
                  {surah.revelation_place === 'Makki' ? t('quranPage.makki') : t('quranPage.madani')} •{' '}
                  {surah.ayah_count} {t('quranPage.ayahs')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-sm">
              <span className="font-arabic text-arabic-lg text-primary" lang="ar" dir="rtl">
                {surah.name_ar}
              </span>
              <button
                type="button"
                onClick={handleToggleBookmark}
                className={`inline-flex items-center gap-xs px-md py-sm min-h-[44px] rounded-md border font-label text-label-lg ${
                  bookmarked
                    ? 'border-gold-accent bg-gold-container text-gold-text'
                    : 'border-outline bg-surface text-on-surface hover:border-gold-accent'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${bookmarked ? 'icon-filled' : ''}`}
                  aria-hidden="true"
                >
                  bookmark
                </span>
                <span>{bookmarked ? t('quranPage.bookmarked') : t('quranPage.bookmarkSurah')}</span>
              </button>
            </div>
          </div>

          <section className="bg-surface rounded-lg border border-outline p-md shadow-sm flex items-center justify-between gap-sm">
            <div className="flex items-center gap-xs">
              <span className="font-label text-label-sm text-muted">{t('quranPage.fontSize')}</span>
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
                className="w-[40px] h-[40px] rounded-md border border-outline font-label text-label-sm hover:bg-surface-container"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
                className="w-[40px] h-[40px] rounded-md border border-outline font-label text-label-sm hover:bg-surface-container"
              >
                A+
              </button>
            </div>
            <span className="px-sm py-xs rounded-full bg-primary-container text-primary font-label text-label-sm">
              Arabic + EN + اردو
            </span>
          </section>

          {audioUrl ? (
            <section className="bg-sanctuary-dark text-on-sanctuary-dark rounded-lg p-md shadow-sm flex flex-col gap-sm">
              <p className="font-label text-label-sm text-gold-accent">{t('quranPage.audioTitle')}</p>
              <audio
                ref={audioRef}
                controls
                src={audioUrl}
                onError={() => setAudioError(t('quranPage.audioError'))}
                className="w-full"
              />
            </section>
          ) : null}

          {audioError ? (
            <div
              role="alert"
              className="rounded-md border border-error bg-error-container text-on-error-container p-md font-body text-body-md"
            >
              {audioError}
            </div>
          ) : null}

          {ayahs.length === 0 ? (
            <EmptyState
              icon="auto_stories"
              title={t('quranPage.emptyAyahsTitle')}
              body={t('quranPage.emptyAyahsBody')}
            />
          ) : (
            <div className="flex flex-col gap-md">
              {ayahs.map((ayah) => (
                <article
                  key={ayah.id}
                  className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md"
                >
                  <div className="flex items-center justify-between gap-sm">
                    <span className="px-sm py-xs rounded-full bg-primary-container text-primary font-label text-label-sm tabular-nums">
                      Ayah {surah.number}:{ayah.number}
                    </span>
                    <div className="flex items-center gap-xs">
                      <ScholarBadge record={ayah} />
                      <button
                        type="button"
                        aria-label={t('quranPage.audioTitle')}
                        onClick={() => handlePlayAyah(ayah.audio_url)}
                        className="w-[40px] h-[40px] rounded-full bg-primary-container text-primary flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          play_arrow
                        </span>
                      </button>
                    </div>
                  </div>
                  <p
                    className="font-arabic text-on-surface text-right"
                    style={{ fontSize: `${Math.round(28 * fontScale)}px`, lineHeight: '1.9' }}
                    lang="ar"
                    dir="rtl"
                  >
                    {ayah.text_ar}
                  </p>
                  <p className="font-body text-body-md text-on-surface">{ayah.translation_en}</p>
                  <p className="font-urdu text-urdu-md text-muted text-right" dir="rtl" lang="ur">
                    {ayah.translation_ur}
                  </p>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </PublicLayout>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import type { PrayerName, TrackerState } from '../types/database';

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const EMPTY_TRACKER: TrackerState = {
  dailyPrayers: {},
  fastDates: [],
  qazaCount: 0,
  quranPagesRead: 0,
  quranTotalPages: 604,
  quranCurrentJuz: 1,
  quranCurrentSurah: 'Al-Fatihah',
};

export function TrackerPage() {
  const { t } = useTranslation();
  const [state, setState] = useState<TrackerState>(() =>
    readStorage<TrackerState>(STORAGE_KEYS.TRACKER, EMPTY_TRACKER)
  );
  const [pagesInput, setPagesInput] = useState(String(state.quranPagesRead));

  useEffect(() => {
    writeStorage(STORAGE_KEYS.TRACKER, state);
  }, [state]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMap = state.dailyPrayers[todayKey] ?? {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
  const prayedCount = PRAYERS.filter((p) => todayMap[p]).length;
  const fastLoggedToday = state.fastDates.includes(todayKey);
  const quranPct = Math.min(100, Math.round((state.quranPagesRead / state.quranTotalPages) * 100));

  const togglePrayer = (p: PrayerName) => {
    setState((prev) => {
      const current = prev.dailyPrayers[todayKey] ?? {
        fajr: false,
        dhuhr: false,
        asr: false,
        maghrib: false,
        isha: false,
      };
      return {
        ...prev,
        dailyPrayers: {
          ...prev.dailyPrayers,
          [todayKey]: { ...current, [p]: !current[p] },
        },
      };
    });
  };

  const toggleTodayFast = () => {
    setState((prev) => {
      const exists = prev.fastDates.includes(todayKey);
      return {
        ...prev,
        fastDates: exists
          ? prev.fastDates.filter((d) => d !== todayKey)
          : [...prev.fastDates, todayKey],
      };
    });
  };

  const adjustQaza = (delta: number) => {
    setState((prev) => ({ ...prev, qazaCount: Math.max(0, prev.qazaCount + delta) }));
  };

  const handleSavePages = () => {
    const parsed = Number(pagesInput);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(0, Math.min(604, Math.round(parsed)));
    const juz = Math.max(1, Math.min(30, Math.ceil((clamped || 1) / 20)));
    setState((prev) => ({ ...prev, quranPagesRead: clamped, quranCurrentJuz: juz }));
    setPagesInput(String(clamped));
  };

  return (
    <PublicLayout>
      <div>
        <p className="font-label text-label-sm text-gold-text">{t('trackerPage.subtitle')}</p>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('trackerPage.title')}</h1>
      </div>

      {/* Private Local Notice */}
      <aside className="rounded-lg border border-outline bg-primary-container/60 p-md flex items-start gap-sm text-on-primary-container font-body text-body-md">
        <span className="material-symbols-outlined text-primary text-[20px] shrink-0" aria-hidden="true">
          lock
        </span>
        <span>{t('trackerPage.privateNote')}</span>
      </aside>

      {/* Today's Prayers */}
      <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="font-title text-title-md text-on-surface">{t('trackerPage.todayPrayers')}</h2>
          <span className="font-label text-label-sm text-primary tabular-nums">
            {t('trackerPage.prayedCount', { count: prayedCount })}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-xs sm:gap-sm">
          {PRAYERS.map((p) => {
            const done = todayMap[p];
            return (
              <button
                key={p}
                type="button"
                aria-pressed={done}
                onClick={() => togglePrayer(p)}
                className={`min-h-[76px] rounded-md border p-sm flex flex-col items-center justify-center gap-xs transition-colors ${
                  done
                    ? 'border-primary bg-primary-container/60 text-primary'
                    : 'border-outline bg-surface text-on-surface hover:border-gold-accent'
                }`}
              >
                <span
                  className={`w-[24px] h-[24px] rounded-sm border flex items-center justify-center ${
                    done ? 'bg-primary border-primary text-on-primary' : 'border-outline-strong'
                  }`}
                >
                  {done ? (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      check
                    </span>
                  ) : null}
                </span>
                <span className="font-label text-label-sm">{t(`prayers.${p}`)}</span>
              </button>
            );
          })}
        </div>
        {prayedCount === 0 && state.fastDates.length === 0 && state.qazaCount === 0 ? (
          <p className="font-label text-label-sm text-muted">{t('trackerPage.firstUseNote')}</p>
        ) : null}
      </section>

      {/* Roza & Qaza */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
        <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">{t('trackerPage.rozaTitle')}</h2>
            <span className="material-symbols-outlined text-gold-text text-[22px]" aria-hidden="true">
              wb_twilight
            </span>
          </div>
          <p className="font-display text-display-lg-mobile text-primary tabular-nums">
            {state.fastDates.length}
          </p>
          <p className="font-body text-body-md text-muted">{t('trackerPage.rozaHint')}</p>
          <button
            type="button"
            onClick={toggleTodayFast}
            className={`mt-xs min-h-[44px] rounded-md border font-label text-label-sm transition-colors ${
              fastLoggedToday
                ? 'bg-primary text-on-primary border-primary'
                : 'border-gold-accent text-gold-text hover:bg-gold-container/40'
            }`}
          >
            {fastLoggedToday ? t('trackerPage.fastLoggedToday') : t('trackerPage.logTodayFast')}
          </button>
        </section>

        <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">{t('trackerPage.qazaTitle')}</h2>
            <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
              history
            </span>
          </div>
          <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
            {state.qazaCount}
          </p>
          <p className="font-body text-body-md text-muted">{t('trackerPage.qazaHint')}</p>
          <div className="grid grid-cols-2 gap-xs mt-xs">
            <button
              type="button"
              onClick={() => adjustQaza(-1)}
              className="min-h-[44px] rounded-md bg-surface-container text-on-surface font-label text-label-sm hover:bg-primary-container transition-colors"
            >
              {t('trackerPage.qazaMinus')}
            </button>
            <button
              type="button"
              onClick={() => adjustQaza(1)}
              className="min-h-[44px] rounded-md border border-outline bg-surface text-on-surface font-label text-label-sm hover:border-gold-accent transition-colors"
            >
              {t('trackerPage.qazaPlus')}
            </button>
          </div>
        </section>
      </div>

      {/* Quran Reading Progress */}
      <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <div>
            <h2 className="font-title text-title-md text-on-surface">
              {t('trackerPage.quranProgress')}
            </h2>
            <p className="font-body text-body-md text-muted tabular-nums">
              Juz {state.quranCurrentJuz} • {state.quranPagesRead} / {state.quranTotalPages}{' '}
              {t('trackerPage.pagesLabel')}
            </p>
          </div>
          <span className="px-sm py-xs rounded-full bg-primary-container text-primary font-label text-label-sm tabular-nums">
            {quranPct}%
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${quranPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex items-center gap-xs">
            <input
              type="number"
              min="0"
              max="604"
              value={pagesInput}
              aria-label={t('trackerPage.updatePages')}
              onChange={(e) => setPagesInput(e.target.value)}
              className="w-[100px] min-h-[44px] rounded-md border border-outline-strong px-sm py-xs text-body-md tabular-nums"
            />
            <button
              type="button"
              onClick={handleSavePages}
              className="px-md min-h-[44px] rounded-md border border-outline text-on-surface font-label text-label-sm hover:bg-surface-container"
            >
              {t('trackerPage.updatePages')}
            </button>
          </div>
          <Link
            to="/quran"
            className="inline-flex items-center px-lg min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
          >
            {t('trackerPage.continueReading')}
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}

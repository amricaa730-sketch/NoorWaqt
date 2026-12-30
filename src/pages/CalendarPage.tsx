import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import {
  buildGregorianMonthGrid,
  formatGregorianDate,
  gregorianToHijri,
  HIJRI_MONTHS_EN,
  HIJRI_MONTHS_UR,
  hijriToGregorian,
} from '../lib/hijri';
import { getPublishedEvents } from '../services/contentService';
import type { IslamicEvent } from '../types/database';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];

export function CalendarPage() {
  const { t } = useTranslation();
  const { preferences, effectiveHijriOffset } = useAppSettings();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [events, setEvents] = useState<IslamicEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState<'g2h' | 'h2g'>('g2h');
  const [gregInput, setGregInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [hijriYearInput, setHijriYearInput] = useState('1448');
  const [hijriMonthInput, setHijriMonthInput] = useState('9');
  const [hijriDayInput, setHijriDayInput] = useState('1');
  const [convertedResult, setConvertedResult] = useState<string | null>(null);
  const [converterError, setConverterError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getPublishedEvents()
      .then((rows) => {
        if (active) setEvents(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cells = buildGregorianMonthGrid(cursor.year, cursor.month, effectiveHijriOffset);
  const monthLabel = new Intl.DateTimeFormat(preferences.language === 'ur' ? 'ur-PK' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(cursor.year, cursor.month, 1));

  const visibleHijriMonths = new Set(cells.filter((c) => c.inCurrentMonth).map((c) => c.hijri.month));
  const monthEvents = events.filter((ev) => visibleHijriMonths.has(ev.hijri_month));
  const todayStr = new Date().toDateString();

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handleConvert = () => {
    setConverterError(null);
    if (mode === 'g2h') {
      const parsed = new Date(`${gregInput}T12:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        setConverterError(t('calendarPage.invalidDate'));
        setConvertedResult(null);
        return;
      }
      const h = gregorianToHijri(parsed, effectiveHijriOffset);
      setConvertedResult(preferences.language === 'ur' ? h.formattedUr : h.formattedEn);
    } else {
      const y = Number(hijriYearInput);
      const m = Number(hijriMonthInput);
      const d = Number(hijriDayInput);
      const g = hijriToGregorian(y, m, d, effectiveHijriOffset);
      if (!g) {
        setConverterError(t('calendarPage.invalidDate'));
        setConvertedResult(null);
        return;
      }
      setConvertedResult(formatGregorianDate(g, preferences.language));
    }
  };

  const weekdays = preferences.language === 'ur' ? WEEKDAYS_UR : WEEKDAYS_EN;

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('calendarPage.title')}</h1>
        <p className="font-body text-body-md text-muted">
          {t('calendarPage.subtitle')} • {t('moonSightingNote')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-md lg:gap-lg items-start">
        <section className="lg:col-span-8 bg-surface rounded-lg border border-outline p-md lg:p-lg shadow-sm flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={t('calendarPage.prevMonth')}
              className="w-[44px] h-[44px] rounded-md border border-outline flex items-center justify-center hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <h2 className="font-title text-title-lg text-on-surface">{monthLabel}</h2>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={t('calendarPage.nextMonth')}
              className="w-[44px] h-[44px] rounded-md border border-outline flex items-center justify-center hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-xs text-center">
            {weekdays.map((wd) => (
              <div key={wd} className="font-label text-label-sm text-muted py-xs">
                {wd}
              </div>
            ))}
            {cells.map((cell) => {
              const isToday = cell.date.toDateString() === todayStr;
              return (
                <div
                  key={cell.date.toISOString()}
                  className={`min-h-[56px] rounded-md border p-xs flex flex-col items-center justify-center gap-xs tabular-nums ${
                    isToday
                      ? 'border-primary bg-primary-container text-primary font-semibold'
                      : cell.inCurrentMonth
                        ? 'border-outline bg-surface text-on-surface'
                        : 'border-transparent bg-surface-container/40 text-muted'
                  }`}
                >
                  <span className="font-body text-body-md leading-none">{cell.gregorianDay}</span>
                  <span className="font-label text-label-sm text-gold-text leading-none">
                    {cell.hijri.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-4 flex flex-col gap-md">
          {/* Converter */}
          <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
            <h2 className="font-title text-title-lg text-on-surface">
              {t('calendarPage.converterTitle')}
            </h2>
            <div className="grid grid-cols-2 gap-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('g2h');
                  setConvertedResult(null);
                  setConverterError(null);
                }}
                className={`min-h-[40px] rounded-md font-label text-label-sm border ${
                  mode === 'g2h'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-on-surface'
                }`}
              >
                {t('calendarPage.gregToHijri')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('h2g');
                  setConvertedResult(null);
                  setConverterError(null);
                }}
                className={`min-h-[40px] rounded-md font-label text-label-sm border ${
                  mode === 'h2g'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-on-surface'
                }`}
              >
                {t('calendarPage.hijriToGreg')}
              </button>
            </div>

            {mode === 'g2h' ? (
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface">
                  {t('calendarPage.gregDate')}
                </span>
                <input
                  type="date"
                  value={gregInput}
                  onChange={(e) => setGregInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
            ) : (
              <div className="grid grid-cols-3 gap-xs">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm">{t('calendarPage.hijriDay')}</span>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={hijriDayInput}
                    onChange={(e) => setHijriDayInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border border-outline-strong px-sm py-sm text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm">{t('calendarPage.hijriMonth')}</span>
                  <select
                    value={hijriMonthInput}
                    onChange={(e) => setHijriMonthInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border border-outline-strong px-xs py-sm text-body-md"
                  >
                    {(preferences.language === 'ur' ? HIJRI_MONTHS_UR : HIJRI_MONTHS_EN).map((m, i) => (
                      <option key={m} value={i + 1}>
                        {i + 1}. {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm">{t('calendarPage.hijriYear')}</span>
                  <input
                    type="number"
                    min="1300"
                    max="1600"
                    value={hijriYearInput}
                    onChange={(e) => setHijriYearInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border border-outline-strong px-sm py-sm text-body-md tabular-nums"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleConvert}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
            >
              {t('calendarPage.convert')}
            </button>

            {converterError ? (
              <p role="alert" className="font-label text-label-sm text-error">
                {converterError}
              </p>
            ) : null}
            {convertedResult ? (
              <div className="rounded-md bg-primary-container/60 border border-primary/30 p-md">
                <p className="font-label text-label-sm text-primary">{t('calendarPage.result')}</p>
                <p className="font-title text-title-md text-on-surface mt-xs tabular-nums">
                  {convertedResult}
                </p>
              </div>
            ) : null}
          </section>

          {/* Events */}
          <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
            <h2 className="font-title text-title-lg text-on-surface">
              {t('calendarPage.eventsTitle')}
            </h2>
            {loading ? (
              <LoadingState rows={2} />
            ) : monthEvents.length === 0 ? (
              <EmptyState
                icon="event"
                title={t('calendarPage.eventsTitle')}
                body={t('calendarPage.emptyEvents')}
              />
            ) : (
              <div className="flex flex-col gap-sm">
                {monthEvents.map((ev) => (
                  <article key={ev.id} className="rounded-md border border-outline p-md">
                    <p className="font-label text-label-sm text-gold-text tabular-nums">
                      {ev.hijri_day}{' '}
                      {(preferences.language === 'ur' ? HIJRI_MONTHS_UR : HIJRI_MONTHS_EN)[
                        ev.hijri_month - 1
                      ]}
                    </p>
                    <h3 className="font-title text-title-md text-on-surface">
                      {preferences.language === 'ur' ? ev.title_ur : ev.title_en}
                    </h3>
                    <p className="font-body text-body-md text-muted mt-xs">
                      {preferences.language === 'ur' ? ev.description_ur : ev.description_en}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}

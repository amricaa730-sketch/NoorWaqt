import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, LoadingState } from '../components/StateBlocks';
import { ScholarBadge } from '../components/ScholarBadge';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { formatGregorianDate, getRamadanInfo } from '../lib/hijri';
import {
  calculatePrayerSchedule,
  formatCountdown,
  formatPrayerTime,
  scheduleToCsv,
} from '../lib/prayer';
import { getPublishedDuas } from '../services/contentService';
import type { Dua } from '../types/database';

export function RamadanPage() {
  const { t } = useTranslation();
  const { preferences, effectiveHijriOffset } = useAppSettings();
  const [now, setNow] = useState(() => new Date());
  const [duas, setDuas] = useState<Dua[]>([]);
  const [loadingDuas, setLoadingDuas] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    getPublishedDuas()
      .then((rows) => {
        if (!active) return;
        setDuas(rows.filter((d) => d.category.toLowerCase().includes('ramadan')));
      })
      .finally(() => {
        if (active) setLoadingDuas(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const ramadan = getRamadanInfo(now, effectiveHijriOffset);
  const todaySchedule = calculatePrayerSchedule(
    preferences.city,
    now,
    preferences.method,
    preferences.fiqh
  );
  const cityLabel =
    preferences.language === 'ur'
      ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
      : `${preferences.city.name}, ${preferences.city.country}`;

  const timetable = ramadan.days.map((entry) => {
    const sched = calculatePrayerSchedule(
      preferences.city,
      entry.gregorianDate,
      preferences.method,
      preferences.fiqh
    );
    return {
      roza: entry.roza,
      date: entry.gregorianDate,
      sehri: formatPrayerTime(sched.fajr, preferences.city.timezone),
      iftar: formatPrayerTime(sched.maghrib, preferences.city.timezone),
    };
  });

  const handleDownloadCsv = () => {
    const csv = scheduleToCsv(
      timetable.map((row) => ({
        col1: `${String(row.roza).padStart(2, '0')} Ramadan`,
        col2: formatGregorianDate(row.date, 'en'),
        col3: row.sehri,
        col4: row.iftar,
      })),
      ['Roza', 'Approx. Date', 'Sehri Ends', 'Iftar (Maghrib)']
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noorwaqt-ramadan-${ramadan.ramadanYear}-${preferences.city.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const beforeMaghrib = now.getTime() < todaySchedule.maghrib.getTime();
  const countdownTarget = beforeMaghrib ? todaySchedule.maghrib : todaySchedule.fajr;
  const countdownLabel = beforeMaghrib
    ? t('ramadanPage.countdownUntilIftar')
    : t('ramadanPage.countdownUntilSehri');

  return (
    <PublicLayout>
      {/* Hero Banner matching Stitch Ramadan layout */}
      <section className="relative overflow-hidden rounded-lg bg-sanctuary-dark text-on-sanctuary-dark p-lg lg:p-xl shadow-sm islamic-geo-pattern">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
          <div className="flex flex-col gap-xs">
            <p className="font-label text-label-sm text-gold-accent">
              Ramadan {ramadan.ramadanYear} AH • {cityLabel} ({t(`fiqh.${preferences.fiqh}`)})
            </p>
            {ramadan.isRamadan ? (
              <div className="flex flex-wrap items-baseline gap-sm">
                <span className="font-display text-display-lg-mobile lg:text-display-lg text-on-sanctuary-dark tabular-nums">
                  {formatCountdown(countdownTarget, now)}
                </span>
                <span className="font-title text-title-lg text-on-sanctuary-dark/80">
                  {countdownLabel}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-baseline gap-sm">
                <span className="font-display text-display-lg-mobile lg:text-display-lg text-on-sanctuary-dark tabular-nums">
                  {ramadan.daysUntilStart}
                </span>
                <span className="font-title text-title-lg text-on-sanctuary-dark/85">
                  {t('ramadanPage.daysLeft')} • {t('ramadanPage.expectedStart')}{' '}
                  {formatGregorianDate(ramadan.startDate, preferences.language)}
                </span>
              </div>
            )}
            <p className="font-body text-body-md text-on-sanctuary-dark/80">
              {t('moonSightingNote')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-lg">
            <div>
              <p className="font-label text-label-sm text-on-sanctuary-dark/75">
                {t('ramadanPage.todaySehri')}
              </p>
              <p className="font-title text-title-lg text-gold-accent tabular-nums">
                {formatPrayerTime(todaySchedule.fajr, preferences.city.timezone)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-sanctuary-dark/75">
                {t('ramadanPage.todayIftar')}
              </p>
              <p className="font-title text-title-lg text-gold-accent tabular-nums">
                {formatPrayerTime(todaySchedule.maghrib, preferences.city.timezone)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-xs px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span>{t('ramadanPage.download30Day')}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-md lg:gap-lg items-start">
        {/* 30-day timetable */}
        <section className="lg:col-span-8 bg-surface rounded-lg border border-outline shadow-sm overflow-hidden">
          <div className="p-md lg:p-lg flex flex-wrap items-center justify-between gap-sm border-b border-outline">
            <h2 className="font-title text-title-lg text-on-surface">
              {t('ramadanPage.timetableTitle')}
            </h2>
            <p className="font-label text-label-sm text-muted">
              {cityLabel} • {preferences.method}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-primary-container/70 text-on-primary-container font-label text-label-sm">
                <tr>
                  <th className="py-sm px-md text-start">{t('ramadanPage.roza')}</th>
                  <th className="py-sm px-md text-start">{t('ramadanPage.approxDate')}</th>
                  <th className="py-sm px-md text-start">{t('ramadanPage.sehriEnds')}</th>
                  <th className="py-sm px-md text-start">{t('ramadanPage.iftarMaghrib')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline font-body text-body-md tabular-nums">
                {timetable.map((row) => (
                  <tr key={row.roza}>
                    <td className="py-sm px-md whitespace-nowrap">
                      {String(row.roza).padStart(2, '0')} Ramadan
                    </td>
                    <td className="py-sm px-md whitespace-nowrap">
                      {formatGregorianDate(row.date, preferences.language)}
                    </td>
                    <td className="py-sm px-md">{row.sehri}</td>
                    <td className="py-sm px-md">{row.iftar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Verified Roza Duas */}
        <section className="lg:col-span-4 bg-surface rounded-lg border border-outline p-md lg:p-lg shadow-sm flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-title text-title-lg text-on-surface">
              {t('ramadanPage.duasTitle')}
            </h2>
          </div>
          {loadingDuas ? (
            <LoadingState rows={2} />
          ) : duas.length === 0 ? (
            <EmptyState
              icon="volunteer_activism"
              title={t('ramadanPage.duasTitle')}
              body={t('ramadanPage.noDuasPublished')}
            />
          ) : (
            <div className="flex flex-col gap-sm">
              {duas.map((dua) => (
                <article
                  key={dua.id}
                  className="rounded-md border border-outline bg-surface-container/60 p-md flex flex-col gap-xs"
                >
                  <div className="flex items-center justify-between gap-xs">
                    <h3 className="font-label text-label-lg text-primary">
                      {preferences.language === 'ur' ? dua.title_ur : dua.title_en}
                    </h3>
                    <ScholarBadge record={dua} />
                  </div>
                  <p className="font-arabic text-arabic-md text-on-surface text-right" lang="ar" dir="rtl">
                    {dua.text_ar}
                  </p>
                  <p className="font-body text-body-md text-muted">
                    {preferences.language === 'ur' ? dua.translation_ur : dua.translation_en}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicLayout>
  );
}

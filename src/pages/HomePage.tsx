import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { formatGregorianDate, getRamadanInfo, gregorianToHijri } from '../lib/hijri';
import { calculatePrayerSchedule, formatCountdown, formatPrayerTime } from '../lib/prayer';
import { readStorage, STORAGE_KEYS } from '../lib/storage';
import type { PrayerName, QuranBookmark } from '../types/database';

const DAILY_TOOLS = [
  { to: '/prayer-times', labelKey: 'tools.masail', altKey: 'nav.prayer', icon: 'schedule' },
  { to: '/qibla', labelKey: 'tools.qibla', icon: 'explore' },
  { to: '/ramadan', labelKey: 'tools.ramadan', icon: 'dark_mode' },
  { to: '/calendar', labelKey: 'tools.calendar', icon: 'calendar_month' },
  { to: '/zakat', labelKey: 'tools.zakat', icon: 'calculate' },
  { to: '/tracker', labelKey: 'tools.tracker', icon: 'check_circle' },
  { to: '/mosques', labelKey: 'tools.mosques', icon: 'location_on' },
  { to: '/inheritance', labelKey: 'tools.inheritance', icon: 'account_balance' },
];

const GUIDANCE_TOOLS = [
  { to: '/quran', labelKey: 'nav.quran', icon: 'auto_stories' },
  { to: '/hadith', labelKey: 'tools.hadith', icon: 'library_books' },
  { to: '/duas', labelKey: 'tools.duas', icon: 'volunteer_activism' },
  { to: '/masail', labelKey: 'tools.masail', icon: 'gavel' },
  { to: '/hajj-umrah', labelKey: 'tools.hajj', icon: 'mosque' },
  { to: '/kids', labelKey: 'tools.kids', icon: 'child_care' },
  { to: '/assistant', labelKey: 'tools.assistant', icon: 'forum' },
];

export function HomePage() {
  const { t } = useTranslation();
  const { preferences, effectiveHijriOffset } = useAppSettings();
  const [now, setNow] = useState(() => new Date());
  const [bookmark] = useState<QuranBookmark | null>(() =>
    readStorage<QuranBookmark | null>(STORAGE_KEYS.CONTINUE_READING, null)
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const schedule = calculatePrayerSchedule(
    preferences.city,
    now,
    preferences.method,
    preferences.fiqh
  );
  const hijri = gregorianToHijri(now, effectiveHijriOffset);
  const ramadan = getRamadanInfo(now, effectiveHijriOffset);
  const cityLabel =
    preferences.language === 'ur'
      ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
      : `${preferences.city.name}, ${preferences.city.country}`;
  const prayers: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  return (
    <PublicLayout>
      {/* Sanctuary Hero */}
      <section className="relative overflow-hidden rounded-lg bg-sanctuary-dark text-on-sanctuary-dark p-lg lg:p-xl shadow-sm islamic-geo-pattern">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
          <div className="flex flex-col gap-xs">
            <p className="font-label text-label-sm text-gold-accent">
              {preferences.language === 'ur' ? hijri.formattedUr : hijri.formattedEn} • {cityLabel}
            </p>
            <h1 className="font-headline text-headline-md lg:text-display-lg text-on-sanctuary-dark">
              {t('home.greeting')}
            </h1>
            <p className="font-body text-body-md text-on-sanctuary-dark/80">
              {formatGregorianDate(now, preferences.language)} • {t(`fiqh.${preferences.fiqh}`)} •{' '}
              {ramadan.isRamadan
                ? t('home.inRamadan')
                : `${ramadan.daysUntilStart} ${t('home.daysToRamadan')}`}
            </p>
            <p className="font-label text-label-sm text-on-sanctuary-dark/70 mt-xs">
              {t('moonSightingNote')}
            </p>
          </div>

          <div className="p-md lg:p-lg rounded-md bg-sanctuary-dark/75 border border-gold-accent/35 flex flex-col gap-xs min-w-[240px]">
            <p className="font-label text-label-sm text-gold-accent uppercase tracking-wide">
              {t('home.nextPrayerLabel')}
            </p>
            <div className="flex items-baseline justify-between gap-md">
              <span className="font-headline text-headline-md text-on-sanctuary-dark">
                {t(`prayers.${schedule.nextPrayer}`)}
              </span>
              <span className="font-title text-title-lg text-gold-accent tabular-nums" dir="ltr">
                {formatPrayerTime(schedule.nextPrayerTime, preferences.city.timezone)}
              </span>
            </div>
            <p className="font-display text-display-lg-mobile text-on-sanctuary-dark tabular-nums" dir="ltr">
              {formatCountdown(schedule.nextPrayerTime, now)}
            </p>
          </div>
        </div>
      </section>

      {/* Today's Prayer Strip + Continue Reading */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-md lg:gap-lg">
        <section className="lg:col-span-2 bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-title text-title-lg text-on-surface">{t('home.todaySchedule')}</h2>
            <Link
              to="/prayer-times"
              className="font-label text-label-lg text-primary hover:underline min-h-[32px] inline-flex items-center"
            >
              {t('home.viewFullSchedule')}
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-sm">
            {prayers.map((p) => {
              const isNext =
                schedule.nextPrayer === p || (schedule.nextPrayer === 'fajr_tomorrow' && p === 'fajr');
              return (
                <div
                  key={p}
                  className={`rounded-md border p-md flex flex-col gap-xs last:col-span-2 sm:last:col-span-1 ${
                    isNext
                      ? 'border-primary bg-primary-container/60'
                      : 'border-outline bg-surface'
                  }`}
                >
                  <span
                    className={`font-label text-label-sm ${
                      isNext ? 'text-primary font-semibold' : 'text-muted'
                    }`}
                  >
                    {t(`prayers.${p}`)}
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums" dir="ltr">
                    {formatPrayerTime(schedule[p], preferences.city.timezone)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <p className="font-label text-label-sm text-gold-text">{t('home.continueReading')}</p>
            {bookmark ? (
              <>
                <div className="flex items-baseline justify-between gap-sm">
                  <h2 className="font-title text-title-lg text-on-surface">
                    {bookmark.surahNameEn}
                  </h2>
                  <span className="font-arabic text-arabic-md text-primary" lang="ar" dir="rtl">
                    {bookmark.surahNameAr}
                  </span>
                </div>
                <p className="font-body text-body-md text-muted tabular-nums">
                  {bookmark.surahNumber}:{bookmark.ayahNumber}
                </p>
              </>
            ) : (
              <p className="font-body text-body-md text-muted">{t('home.noBookmark')}</p>
            )}
          </div>
          <Link
            to={bookmark ? `/quran/${bookmark.surahNumber}` : '/quran'}
            className="inline-flex items-center justify-center gap-xs px-md py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_stories
            </span>
            <span>{bookmark ? t('quranPage.resumeSurah') : t('home.browseQuran')}</span>
          </Link>
        </section>
      </div>

      {/* Quick Access Grids */}
      <section className="flex flex-col gap-sm">
        <h2 className="font-title text-title-lg text-on-surface">{t('home.dailyTools')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm lg:gap-md">
          {DAILY_TOOLS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="bg-surface rounded-lg border border-outline p-md shadow-sm flex items-center gap-sm min-h-[68px] hover:border-gold-accent transition-colors"
            >
              <span className="w-[40px] h-[40px] rounded-md bg-primary-container text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {tool.icon}
                </span>
              </span>
              <span className="font-label text-label-lg text-on-surface">
                {t(tool.altKey ?? tool.labelKey)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-sm">
        <h2 className="font-title text-title-lg text-on-surface">{t('home.learnAndGuidance')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm lg:gap-md">
          {GUIDANCE_TOOLS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="bg-surface rounded-lg border border-outline p-md shadow-sm flex items-center gap-sm min-h-[68px] hover:border-gold-accent transition-colors"
            >
              <span className="w-[40px] h-[40px] rounded-md bg-gold-container text-gold-text flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {tool.icon}
                </span>
              </span>
              <span className="font-label text-label-lg text-on-surface">{t(tool.labelKey)}</span>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}

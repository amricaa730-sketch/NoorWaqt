import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { findNearestCity, searchCities } from '../lib/cities';
import { gregorianToHijri } from '../lib/hijri';
import {
  calculateMonthlySchedule,
  calculatePrayerSchedule,
  formatCountdown,
  formatPrayerTime,
  scheduleToCsv,
} from '../lib/prayer';
import type { PrayerName } from '../types/database';

const PRAYER_ICONS: Record<PrayerName, string> = {
  fajr: 'wb_twilight',
  dhuhr: 'wb_sunny',
  asr: 'light_mode',
  maghrib: 'nights_stay',
  isha: 'bedtime',
};

export function PrayerTimesPage() {
  const { t } = useTranslation();
  const { preferences, effectiveHijriOffset, setCity, togglePrayerReminder } = useAppSettings();
  const [now, setNow] = useState(() => new Date());
  const [cityQuery, setCityQuery] = useState('');
  const [locationDenied, setLocationDenied] = useState(false);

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
  const monthly = calculateMonthlySchedule(
    preferences.city,
    now.getFullYear(),
    now.getMonth(),
    preferences.method,
    preferences.fiqh
  );
  const hijri = gregorianToHijri(now, effectiveHijriOffset);
  const cityLabel =
    preferences.language === 'ur'
      ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
      : `${preferences.city.name}, ${preferences.city.country}`;
  const prayers: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const matches = searchCities(cityQuery).slice(0, 8);

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationDenied(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationDenied(false);
        const nearest = findNearestCity(pos.coords.latitude, pos.coords.longitude);
        setCity({ ...nearest, lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocationDenied(true);
      },
      { timeout: 10000 }
    );
  };

  const handleExportCsv = () => {
    const csv = scheduleToCsv(
      monthly.map((row) => ({
        col1: row.date.toISOString().slice(0, 10),
        col2: formatPrayerTime(row.fajr, preferences.city.timezone, false),
        col3: formatPrayerTime(row.dhuhr, preferences.city.timezone, false),
        col4: formatPrayerTime(row.asr, preferences.city.timezone, false),
        col5: formatPrayerTime(row.maghrib, preferences.city.timezone, false),
        col6: formatPrayerTime(row.isha, preferences.city.timezone, false),
      })),
      ['Date', 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noorwaqt-prayers-${preferences.city.id}-${now.getFullYear()}-${now.getMonth() + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthTitle = new Intl.DateTimeFormat(preferences.language === 'ur' ? 'ur-PK' : 'en-US', {
    month: 'short',
    year: 'numeric',
  }).format(now);

  return (
    <PublicLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('prayerPage.title')}</h1>
          <p className="font-body text-body-md text-muted">
            {cityLabel} • {preferences.language === 'ur' ? hijri.formattedUr : hijri.formattedEn}
          </p>
        </div>
        <button
          type="button"
          onClick={handleUseLocation}
          className="inline-flex items-center justify-center gap-xs px-md py-sm min-h-[44px] rounded-md border border-gold-accent bg-surface text-gold-text font-label text-label-lg hover:bg-gold-container/40 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            my_location
          </span>
          <span>{t('useMyLocation')}</span>
        </button>
      </div>

      {locationDenied ? (
        <div
          role="alert"
          className="rounded-lg border border-error bg-error-container text-on-error-container p-md flex items-start gap-sm"
        >
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            location_off
          </span>
          <div>
            <p className="font-label text-label-lg">{t('prayerPage.locationDeniedTitle')}</p>
            <p className="font-body text-body-md">
              {t('prayerPage.locationDeniedBody', { city: cityLabel })}
            </p>
          </div>
        </div>
      ) : null}

      {schedule.highLatitudeAdjusted ? (
        <aside className="rounded-lg border border-gold-accent bg-gold-container/50 p-md flex items-center gap-sm text-on-gold-container font-body text-body-md">
          <span className="material-symbols-outlined text-gold-text text-[20px] shrink-0" aria-hidden="true">
            info
          </span>
          <span>{t('prayerPage.highLatNote')}</span>
        </aside>
      ) : null}

      {/* City Search */}
      <section className="flex flex-col gap-xs relative">
        <label htmlFor="prayer-city-search" className="font-label text-label-lg text-on-surface">
          {t('prayerPage.searchCity')}
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined text-[20px] text-muted absolute start-md top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="prayer-city-search"
            type="search"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder={cityLabel}
            className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface ps-[44px] pe-md py-sm text-body-md text-on-surface"
          />
        </div>
        {cityQuery.trim().length > 0 ? (
          <div className="bg-surface rounded-md border border-outline shadow-sm divide-y divide-outline max-h-60 overflow-y-auto">
            {matches.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCity(c);
                  setCityQuery('');
                  setLocationDenied(false);
                }}
                className="w-full text-start px-md py-sm min-h-[44px] hover:bg-primary-container/50 flex items-center justify-between text-body-md"
              >
                <span>
                  {preferences.language === 'ur' ? `${c.nameUr}، ${c.countryUr}` : `${c.name}, ${c.country}`}
                </span>
                <span className="font-label text-label-sm text-muted tabular-nums">
                  {c.lat.toFixed(1)}, {c.lng.toFixed(1)}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-md lg:gap-lg items-start">
        {/* Daily List */}
        <section className="lg:col-span-5 bg-surface rounded-lg border border-outline shadow-sm divide-y divide-outline overflow-hidden">
          {prayers.map((prayer) => {
            const isNext =
              schedule.nextPrayer === prayer ||
              (schedule.nextPrayer === 'fajr_tomorrow' && prayer === 'fajr');
            const reminderOn = preferences.prayerReminders[prayer];
            return (
              <div
                key={prayer}
                className={`p-md flex items-center justify-between gap-md ${
                  isNext ? 'bg-primary-container/55' : ''
                }`}
              >
                <div className="flex items-center gap-sm min-w-0">
                  <span
                    className={`material-symbols-outlined text-[22px] shrink-0 ${
                      isNext ? 'text-primary' : 'text-muted'
                    }`}
                    aria-hidden="true"
                  >
                    {PRAYER_ICONS[prayer]}
                  </span>
                  <div>
                    <p
                      className={`font-title text-title-md ${
                        isNext ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {t(`prayers.${prayer}`)}
                    </p>
                    {prayer === 'fajr' ? (
                      <p className="font-label text-label-sm text-muted tabular-nums">
                        {t('prayers.sunrise')}{' '}
                        {formatPrayerTime(schedule.sunrise, preferences.city.timezone)}
                      </p>
                    ) : null}
                    {isNext ? (
                      <p className="font-label text-label-sm text-primary tabular-nums">
                        {t('prayers.next')} • {t('prayers.in')}{' '}
                        {formatCountdown(schedule.nextPrayerTime, now)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-sm shrink-0">
                  <span
                    className={`font-title text-title-md tabular-nums ${
                      isNext ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {formatPrayerTime(schedule[prayer], preferences.city.timezone)}
                  </span>
                  <button
                    type="button"
                    aria-pressed={reminderOn}
                    aria-label={t(reminderOn ? 'prayerPage.reminderOff' : 'prayerPage.reminderOn', {
                      prayer: t(`prayers.${prayer}`),
                    })}
                    onClick={() => togglePrayerReminder(prayer)}
                    className={`w-[32px] h-[32px] rounded-sm border flex items-center justify-center transition-colors ${
                      reminderOn
                        ? 'bg-primary border-primary text-on-primary'
                        : 'bg-surface border-outline-strong text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      check
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Monthly Table */}
        <section className="lg:col-span-7 bg-surface rounded-lg border border-outline shadow-sm overflow-hidden flex flex-col">
          <div className="p-md lg:p-lg flex items-center justify-between gap-sm border-b border-outline">
            <h2 className="font-title text-title-lg text-on-surface">
              {t('prayerPage.monthlyTitle')} ({monthTitle})
            </h2>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-xs px-sm py-xs min-h-[40px] rounded-md border border-outline bg-surface text-primary font-label text-label-sm hover:bg-primary-container/50 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                download
              </span>
              <span>{t('downloadCsv')}</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-primary-container/70 text-on-primary-container font-label text-label-sm">
                <tr>
                  <th className="py-sm px-md text-start">{t('prayerPage.date')}</th>
                  <th className="py-sm px-sm text-start">{t('prayers.fajr')}</th>
                  <th className="py-sm px-sm text-start">{t('prayers.dhuhr')}</th>
                  <th className="py-sm px-sm text-start">{t('prayers.asr')}</th>
                  <th className="py-sm px-sm text-start">{t('prayers.maghrib')}</th>
                  <th className="py-sm px-sm text-start">{t('prayers.isha')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline font-body text-body-md tabular-nums">
                {monthly.map((row) => {
                  const isToday = row.date.toDateString() === now.toDateString();
                  return (
                    <tr
                      key={row.date.toISOString()}
                      className={isToday ? 'bg-primary-container/40 font-semibold' : ''}
                    >
                      <td className="py-sm px-md whitespace-nowrap">
                        {row.date.getDate()}{' '}
                        {new Intl.DateTimeFormat('en-US', { month: 'short' }).format(row.date)}
                      </td>
                      <td className="py-sm px-sm">
                        {formatPrayerTime(row.fajr, preferences.city.timezone, false)}
                      </td>
                      <td className="py-sm px-sm">
                        {formatPrayerTime(row.dhuhr, preferences.city.timezone, false)}
                      </td>
                      <td className="py-sm px-sm">
                        {formatPrayerTime(row.asr, preferences.city.timezone, false)}
                      </td>
                      <td className="py-sm px-sm">
                        {formatPrayerTime(row.maghrib, preferences.city.timezone, false)}
                      </td>
                      <td className="py-sm px-sm">
                        {formatPrayerTime(row.isha, preferences.city.timezone, false)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

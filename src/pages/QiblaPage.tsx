import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { BUNDLED_CITIES } from '../lib/cities';
import { calculateQiblaBearing, cardinalDirection, distanceToKaabaKm } from '../lib/prayer';

export function QiblaPage() {
  const { t } = useTranslation();
  const { preferences, setCity } = useAppSettings();
  const [heading, setHeading] = useState<number | null>(null);
  const [compassState, setCompassState] = useState<'idle' | 'active' | 'unavailable'>('idle');

  const bearing = calculateQiblaBearing(preferences.city.lat, preferences.city.lng);
  const cardinal = cardinalDirection(bearing);
  const distanceKm = distanceToKaabaKm(preferences.city.lat, preferences.city.lng);
  const needleRotation = heading !== null ? bearing - heading : bearing;

  useEffect(() => {
    if (compassState !== 'active') return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number') {
        setHeading(webkitHeading);
      } else if (typeof e.alpha === 'number') {
        setHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [compassState]);

  const handleEnableCompass = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setCompassState('unavailable');
      return;
    }
    const devOrient = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrient.requestPermission === 'function') {
      try {
        const res = await devOrient.requestPermission();
        if (res === 'granted') {
          setCompassState('active');
        } else {
          setCompassState('unavailable');
        }
      } catch {
        setCompassState('unavailable');
      }
    } else {
      setCompassState('active');
    }
  };

  return (
    <PublicLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('qiblaPage.title')}</h1>
          <p className="font-body text-body-md text-muted">
            {preferences.language === 'ur'
              ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
              : `${preferences.city.name}, ${preferences.city.country}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleEnableCompass()}
          className="inline-flex items-center justify-center gap-xs px-md py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            explore
          </span>
          <span>
            {compassState === 'active' ? t('qiblaPage.compassActive') : t('qiblaPage.enableCompass')}
          </span>
        </button>
      </div>

      {compassState === 'unavailable' ? (
        <aside className="rounded-lg border border-gold-accent bg-gold-container/50 p-md flex items-start gap-sm text-on-gold-container">
          <span className="material-symbols-outlined text-gold-text text-[20px] shrink-0" aria-hidden="true">
            sensors_off
          </span>
          <div>
            <p className="font-label text-label-lg">{t('qiblaPage.sensorUnavailableTitle')}</p>
            <p className="font-body text-body-md">{t('qiblaPage.sensorUnavailableBody')}</p>
          </div>
        </aside>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-md lg:gap-lg items-start">
        <section className="lg:col-span-7 bg-surface rounded-lg border border-outline p-xl shadow-sm flex flex-col items-center gap-lg">
          <div className="relative w-[240px] h-[240px] rounded-full border-4 border-outline flex items-center justify-center">
            <div className="absolute inset-8 rounded-full border border-dashed border-gold-accent/70" />
            <span className="absolute top-2 font-label text-label-lg text-on-surface">N</span>
            <span className="absolute bottom-2 font-label text-label-sm text-muted">S</span>
            <span className="absolute right-2.5 font-label text-label-sm text-muted">E</span>
            <span className="absolute left-2.5 font-label text-label-sm text-muted">W</span>
            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-150"
              style={{ transform: `rotate(${needleRotation}deg)` }}
            >
              <svg width="160" height="160" viewBox="0 0 160 160" aria-hidden="true">
                <polygon points="80,14 92,80 68,80" fill="#0F5C4D" />
                <polygon points="80,104 88,80 72,80" fill="#C9A24B" />
                <circle cx="80" cy="80" r="9" fill="#C9A24B" stroke="#0B1F1A" strokeWidth="2" />
              </svg>
            </div>
          </div>

          <div className="text-center flex flex-col gap-xs">
            <p className="font-label text-label-sm text-muted">{t('qiblaPage.bearingLabel')}</p>
            <p className="font-display text-display-lg-mobile text-primary tabular-nums" dir="ltr">
              {bearing}° {cardinal}
            </p>
            <p className="font-body text-body-md text-muted tabular-nums">
              {t('qiblaPage.distanceLabel')}: {distanceKm.toLocaleString()} {t('qiblaPage.km')}
            </p>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">
              {t('qiblaPage.cityPicker')}
            </span>
            <select
              value={preferences.city.id}
              onChange={(e) => {
                const chosen = BUNDLED_CITIES.find((c) => c.id === e.target.value);
                if (chosen) setCity(chosen);
              }}
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md text-on-surface"
            >
              {BUNDLED_CITIES.map((c) => {
                const b = calculateQiblaBearing(c.lat, c.lng);
                return (
                  <option key={c.id} value={c.id}>
                    {preferences.language === 'ur' ? `${c.nameUr}، ${c.countryUr}` : `${c.name}, ${c.country}`} ({b}° {cardinalDirection(b)})
                  </option>
                );
              })}
            </select>
          </label>
          <p className="font-body text-body-md text-muted">{t('qiblaPage.subtitle')}</p>
        </section>
      </div>
    </PublicLayout>
  );
}

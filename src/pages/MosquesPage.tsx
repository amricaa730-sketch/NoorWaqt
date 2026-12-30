import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { findNearestCity } from '../lib/cities';
import { fetchNearbyMosques } from '../lib/overpass';
import type { MosqueResult } from '../types/database';

export function MosquesPage() {
  const { t } = useTranslation();
  const { preferences, setCity } = useAppSettings();
  const [mosques, setMosques] = useState<MosqueResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  const loadMosques = (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    fetchNearbyMosques(lat, lng, 5000)
      .then(setMosques)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMosques(preferences.city.lat, preferences.city.lng);
  }, [preferences.city.lat, preferences.city.lng]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(
        [preferences.city.lat, preferences.city.lng],
        13
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapRef.current);
      markersRef.current = L.layerGroup().addTo(mapRef.current);
    } else {
      mapRef.current.setView([preferences.city.lat, preferences.city.lng], 13);
    }

    const group = markersRef.current;
    if (group) {
      group.clearLayers();
      for (const m of mosques) {
        L.circleMarker([m.lat, m.lng], {
          radius: 7,
          color: '#0B1F1A',
          fillColor: '#0F5C4D',
          fillOpacity: 0.9,
          weight: 2,
        })
          .bindPopup(`${m.name} (${m.distanceKm} km)`)
          .addTo(group);
      }
    }
  }, [mosques, preferences.city.lat, preferences.city.lng]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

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

  return (
    <PublicLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('mosquesPage.title')}</h1>
          <p className="font-body text-body-md text-muted">
            {preferences.language === 'ur'
              ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
              : `${preferences.city.name}, ${preferences.city.country}`}{' '}
            • {t('mosquesPage.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleUseLocation}
          className="inline-flex items-center justify-center gap-xs px-md py-sm min-h-[44px] rounded-md border border-gold-accent bg-surface text-gold-text font-label text-label-lg hover:bg-gold-container/40"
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
          className="rounded-lg border border-error bg-error-container text-on-error-container p-md font-body text-body-md"
        >
          {t('preferences.permissionDenied')}
        </div>
      ) : null}

      <section className="bg-surface rounded-lg border border-outline shadow-sm overflow-hidden">
        <div ref={mapContainerRef} className="w-full h-[300px] lg:h-[380px] z-0" />
        <p className="px-md py-xs border-t border-outline font-label text-label-sm text-muted">
          {t('mosquesPage.attribution')}
        </p>
      </section>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState
          title={t('mosquesPage.errorTitle')}
          body={t('mosquesPage.errorBody')}
          onRetry={() => loadMosques(preferences.city.lat, preferences.city.lng)}
        />
      ) : mosques.length === 0 ? (
        <EmptyState
          icon="location_off"
          title={t('mosquesPage.emptyTitle')}
          body={t('mosquesPage.emptyBody')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {mosques.map((m) => (
            <article
              key={m.id}
              className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex items-center justify-between gap-md"
            >
              <div className="min-w-0">
                <h2 className="font-title text-title-md text-on-surface truncate">{m.name}</h2>
                {m.address ? (
                  <p className="font-body text-body-md text-muted truncate">{m.address}</p>
                ) : null}
                <p className="font-label text-label-sm text-primary mt-xs tabular-nums">
                  {t('mosquesPage.distanceAway', { km: m.distanceKm })}
                </p>
              </div>
              <a
                href={`https://www.openstreetmap.org/directions?to=${m.lat},${m.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-xs px-md py-sm min-h-[44px] rounded-md border border-primary text-primary font-label text-label-sm hover:bg-primary-container/50 shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  directions
                </span>
                <span>{t('mosquesPage.directions')}</span>
              </a>
            </article>
          ))}
        </div>
      )}
    </PublicLayout>
  );
}

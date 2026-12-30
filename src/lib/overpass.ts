import { calculateDistanceKm } from './prayer';
import type { MosqueResult } from '../types/database';

interface OverpassElement {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const cache = new Map<string, { ts: number; data: MosqueResult[] }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchNearbyMosques(
  lat: number,
  lng: number,
  radiusMeters = 5000
): Promise<MosqueResult[]> {
  const key = `${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusMeters}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const query = `[out:json][timeout:15];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${lat},${lng}););out center 30;`;

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) {
    throw new Error(`Overpass API returned ${res.status}`);
  }

  const payload = (await res.json()) as { elements?: OverpassElement[] };
  const elements = payload.elements ?? [];

  const mosques: MosqueResult[] = [];
  for (const el of elements) {
    const elLat = el.lat ?? el.center?.lat;
    const elLng = el.lon ?? el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

    const tags = el.tags ?? {};
    const name = tags.name || tags['name:en'] || tags['name:ur'] || 'Mosque';
    const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);

    mosques.push({
      id: `${el.type}-${el.id}`,
      name,
      lat: elLat,
      lng: elLng,
      distanceKm: calculateDistanceKm(lat, lng, elLat, elLng),
      address: addressParts.length > 0 ? addressParts.join(', ') : undefined,
      source: 'openstreetmap',
    });
  }

  mosques.sort((a, b) => a.distanceKm - b.distanceKm);
  cache.set(key, { ts: Date.now(), data: mosques });
  return mosques;
}

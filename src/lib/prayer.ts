import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import type { CalculationMethodKey, City, FiqhType, PrayerName } from '../types/database';

export const KAABA_LAT = 21.4225;
export const KAABA_LNG = 39.8262;

export interface DailyPrayerSchedule {
  date: Date;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  nextPrayer: PrayerName | 'fajr_tomorrow';
  nextPrayerTime: Date;
  highLatitudeAdjusted: boolean;
}

export const CALCULATION_METHOD_OPTIONS: {
  key: CalculationMethodKey;
  labelEn: string;
  labelUr: string;
}[] = [
  { key: 'Karachi', labelEn: 'University of Islamic Sciences, Karachi', labelUr: 'جامعہ علوم اسلامیہ، کراچی' },
  { key: 'MuslimWorldLeague', labelEn: 'Muslim World League (MWL)', labelUr: 'رابطہ عالم اسلامی' },
  { key: 'NorthAmerica', labelEn: 'ISNA (North America)', labelUr: 'اسنا (شمالی امریکہ)' },
  { key: 'UmmAlQura', labelEn: 'Umm Al-Qura, Makkah', labelUr: 'ام القریٰ، مکہ مکرمہ' },
  { key: 'Egyptian', labelEn: 'Egyptian General Authority', labelUr: 'مصری جنرل اتھارٹی' },
  { key: 'Dubai', labelEn: 'Dubai', labelUr: 'دبئی' },
  { key: 'Singapore', labelEn: 'Singapore / MUIS', labelUr: 'سنگاپور' },
  { key: 'Tehran', labelEn: 'Institute of Geophysics, Tehran', labelUr: 'تہران' },
];

export function buildCalculationParams(
  method: CalculationMethodKey,
  fiqh: FiqhType,
  lat: number
) {
  let params;
  switch (method) {
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MuslimWorldLeague':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }

  params.madhab = fiqh === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  if (Math.abs(lat) >= 48) {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  return params;
}

function isValidDate(d: Date | null | undefined): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

function ensureValidTime(d: Date | undefined, fallback: Date): Date {
  return isValidDate(d) ? d : fallback;
}

export function calculatePrayerSchedule(
  city: Pick<City, 'lat' | 'lng' | 'timezone'>,
  date: Date,
  method: CalculationMethodKey = 'Karachi',
  fiqh: FiqhType = 'hanafi'
): DailyPrayerSchedule {
  const coords = new Coordinates(city.lat, city.lng);
  const params = buildCalculationParams(method, fiqh, city.lat);
  const pt = new PrayerTimes(coords, date, params);
  const highLatitudeAdjusted = Math.abs(city.lat) >= 48;

  const fallbackMidday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const fajr = ensureValidTime(pt.fajr, new Date(fallbackMidday.getTime() - 7 * 3600_000));
  const sunrise = ensureValidTime(pt.sunrise, new Date(fajr.getTime() + 90 * 60_000));
  const dhuhr = ensureValidTime(pt.dhuhr, fallbackMidday);
  const asr = ensureValidTime(pt.asr, new Date(dhuhr.getTime() + 3 * 3600_000));
  const maghrib = ensureValidTime(pt.maghrib, new Date(dhuhr.getTime() + 6 * 3600_000));
  const isha = ensureValidTime(pt.isha, new Date(maghrib.getTime() + 75 * 60_000));

  const nowMs = date.getTime();
  let nextPrayer: PrayerName | 'fajr_tomorrow' = 'fajr_tomorrow';
  let nextPrayerTime: Date;

  if (nowMs < fajr.getTime()) {
    nextPrayer = 'fajr';
    nextPrayerTime = fajr;
  } else if (nowMs < dhuhr.getTime()) {
    nextPrayer = 'dhuhr';
    nextPrayerTime = dhuhr;
  } else if (nowMs < asr.getTime()) {
    nextPrayer = 'asr';
    nextPrayerTime = asr;
  } else if (nowMs < maghrib.getTime()) {
    nextPrayer = 'maghrib';
    nextPrayerTime = maghrib;
  } else if (nowMs < isha.getTime()) {
    nextPrayer = 'isha';
    nextPrayerTime = isha;
  } else {
    const tomorrow = new Date(date.getTime() + 24 * 3600_000);
    const ptTomorrow = new PrayerTimes(coords, tomorrow, params);
    nextPrayer = 'fajr_tomorrow';
    nextPrayerTime = ensureValidTime(
      ptTomorrow.fajr,
      new Date(fajr.getTime() + 24 * 3600_000)
    );
  }

  return {
    date,
    fajr,
    sunrise,
    dhuhr,
    asr,
    maghrib,
    isha,
    nextPrayer,
    nextPrayerTime,
    highLatitudeAdjusted,
  };
}

export function calculateMonthlySchedule(
  city: Pick<City, 'lat' | 'lng' | 'timezone'>,
  year: number,
  monthZeroIndexed: number,
  method: CalculationMethodKey,
  fiqh: FiqhType
): DailyPrayerSchedule[] {
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const rows: DailyPrayerSchedule[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthZeroIndexed, day, 12, 0, 0);
    rows.push(calculatePrayerSchedule(city, d, method, fiqh));
  }
  return rows;
}

export function formatPrayerTime(
  date: Date,
  timezone?: string,
  hour12 = true
): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12,
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12,
    }).format(date);
  }
}

export function formatCountdown(target: Date, now: Date): string {
  const diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  const raw = Qibla(new Coordinates(lat, lng));
  return Math.round(((raw % 360) + 360) % 360);
}

export function cardinalDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function distanceToKaabaKm(lat: number, lng: number): number {
  return calculateDistanceKm(lat, lng, KAABA_LAT, KAABA_LNG);
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function scheduleToCsv(
  rows: { col1: string; col2: string; col3: string; col4: string; col5?: string; col6?: string }[],
  headers: string[]
): string {
  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const lines = [headers.map(escapeCell).join(',')];
  for (const r of rows) {
    const vals = [r.col1, r.col2, r.col3, r.col4];
    if (r.col5 !== undefined) vals.push(r.col5);
    if (r.col6 !== undefined) vals.push(r.col6);
    lines.push(vals.map(escapeCell).join(','));
  }
  return lines.join('\n');
}

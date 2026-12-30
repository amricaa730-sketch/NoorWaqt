export interface HijriDateParts {
  day: number;
  month: number;
  year: number;
  monthNameEn: string;
  monthNameUr: string;
  formattedEn: string;
  formattedUr: string;
}

export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qa'dah",
  'Dhu al-Hijjah',
];

export const HIJRI_MONTHS_UR = [
  'محرم',
  'صفر',
  'ربیع الاول',
  'ربیع الثانی',
  'جمادی الاول',
  'جمادی الثانی',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذوالقعدہ',
  'ذوالحجہ',
];

export function clampHijriOffset(offset: number): number {
  if (!Number.isFinite(offset)) return 0;
  return Math.max(-2, Math.min(2, Math.round(offset)));
}

function shiftDateByDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function gregorianToHijri(date: Date, offsetDays = 0): HijriDateParts {
  const clamped = clampHijriOffset(offsetDays);
  const shifted = shiftDateByDays(date, clamped);

  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  const parts = formatter.formatToParts(shifted);
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '1448');

  const safeMonth = Math.max(1, Math.min(12, month));
  const monthNameEn = HIJRI_MONTHS_EN[safeMonth - 1];
  const monthNameUr = HIJRI_MONTHS_UR[safeMonth - 1];

  return {
    day,
    month: safeMonth,
    year,
    monthNameEn,
    monthNameUr,
    formattedEn: `${day} ${monthNameEn} ${year} AH`,
    formattedUr: `${day} ${monthNameUr} ${year} ھ`,
  };
}

export function hijriToGregorian(
  hijriYear: number,
  hijriMonth: number,
  hijriDay: number,
  offsetDays = 0
): Date | null {
  if (
    !Number.isInteger(hijriYear) ||
    !Number.isInteger(hijriMonth) ||
    !Number.isInteger(hijriDay) ||
    hijriMonth < 1 ||
    hijriMonth > 12 ||
    hijriDay < 1 ||
    hijriDay > 30
  ) {
    return null;
  }

  // Approximate Gregorian year from Hijri year: G ≈ H * 0.970224 + 621.5774
  const approxYear = Math.floor(hijriYear * 0.970224 + 621.5774);
  const start = new Date(approxYear - 1, 0, 1, 12, 0, 0);
  const end = new Date(approxYear + 2, 0, 1, 12, 0, 0);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const h = gregorianToHijri(d, offsetDays);
    if (h.year === hijriYear && h.month === hijriMonth && h.day === hijriDay) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
    }
  }
  return null;
}

export interface RamadanInfo {
  isRamadan: boolean;
  ramadanYear: number;
  startDate: Date;
  days: { roza: number; gregorianDate: Date; hijri: HijriDateParts }[];
  daysUntilStart: number;
}

export function getRamadanInfo(referenceDate: Date, offsetDays = 0): RamadanInfo {
  const currentHijri = gregorianToHijri(referenceDate, offsetDays);
  const isRamadan = currentHijri.month === 9;
  const targetYear = currentHijri.month > 9 ? currentHijri.year + 1 : currentHijri.year;

  let startDate = hijriToGregorian(targetYear, 9, 1, offsetDays);
  if (!startDate) {
    startDate = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), 12, 0, 0);
  }

  const days: { roza: number; gregorianDate: Date; hijri: HijriDateParts }[] = [];
  for (let i = 0; i < 30; i++) {
    const g = shiftDateByDays(startDate, i);
    const h = gregorianToHijri(g, offsetDays);
    if (h.month !== 9 && i >= 28) break;
    days.push({ roza: i + 1, gregorianDate: g, hijri: h });
  }

  const refMidnight = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), 12, 0, 0);
  const diffDays = Math.ceil((startDate.getTime() - refMidnight.getTime()) / (24 * 3600_000));

  return {
    isRamadan,
    ramadanYear: targetYear,
    startDate,
    days,
    daysUntilStart: Math.max(0, diffDays),
  };
}

export interface CalendarCell {
  date: Date;
  gregorianDay: number;
  hijri: HijriDateParts;
  inCurrentMonth: boolean;
}

export function buildGregorianMonthGrid(
  year: number,
  monthZeroIndexed: number,
  offsetDays = 0
): CalendarCell[] {
  const firstOfMonth = new Date(year, monthZeroIndexed, 1, 12, 0, 0);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, monthZeroIndexed, 1 - startWeekday + i, 12, 0, 0);
    cells.push({
      date: d,
      gregorianDay: d.getDate(),
      hijri: gregorianToHijri(d, offsetDays),
      inCurrentMonth: d.getMonth() === monthZeroIndexed,
    });
  }
  return cells;
}

export function formatGregorianDate(date: Date, locale: 'en' | 'ur' = 'en'): string {
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

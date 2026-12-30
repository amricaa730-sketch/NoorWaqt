export type ContentStatus = 'draft' | 'approved' | 'published';

export type FiqhType =
  | 'hanafi'
  | 'shafii'
  | 'maliki'
  | 'hanbali'
  | 'jafari'
  | 'ahl_e_hadith'
  | 'all';

export type LanguageCode = 'en' | 'ur';

export type CalculationMethodKey =
  | 'Karachi'
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'Dubai'
  | 'Singapore'
  | 'Tehran';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface ReviewColumns {
  id: string;
  status: ContentStatus;
  source_reference: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  user_id: string;
  display_name: string;
  created_at: string;
}

export interface Surah extends ReviewColumns {
  number: number;
  name_ar: string;
  name_en: string;
  name_ur: string;
  revelation_place: 'Makki' | 'Madani';
  ayah_count: number;
}

export interface Ayah extends ReviewColumns {
  surah_id: string;
  surah_number?: number;
  number: number;
  text_ar: string;
  translation_en: string;
  translation_ur: string;
  audio_url: string | null;
}

export interface Hadith extends ReviewColumns {
  book: string;
  book_number: number | null;
  hadith_number: string;
  narrator: string;
  text_ar: string;
  text_en: string;
  text_ur: string;
  grade: string | null;
}

export interface Dua extends ReviewColumns {
  category: string;
  title_en: string;
  title_ur: string;
  text_ar: string;
  translation_en: string;
  translation_ur: string;
}

export interface Masail extends ReviewColumns {
  fiqh: FiqhType;
  topic: string;
  question_en: string;
  question_ur: string;
  answer_en: string;
  answer_ur: string;
}

export interface HajjStep extends ReviewColumns {
  journey: 'hajj' | 'umrah';
  step_order: number;
  title_en: string;
  title_ur: string;
  body_en: string;
  body_ur: string;
}

export interface KidsLesson extends ReviewColumns {
  age_group: string;
  title_en: string;
  title_ur: string;
  body_en: string;
  body_ur: string;
  quiz_json: KidsQuizQuestion[];
}

export interface KidsQuizQuestion {
  question_en: string;
  question_ur: string;
  options_en: string[];
  options_ur: string[];
  correct_index: number;
}

export interface IslamicEvent extends ReviewColumns {
  hijri_month: number;
  hijri_day: number;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
}

export interface AppSettings {
  id: number;
  ai_enabled: boolean;
  inheritance_enabled: boolean;
  hijri_offset: number;
  updated_at: string;
}

export interface AiFlag {
  id: string;
  question: string;
  reason: string;
  created_at: string;
}

export type ContentTableName =
  | 'surahs'
  | 'ayahs'
  | 'hadiths'
  | 'duas'
  | 'masail'
  | 'hajj_steps'
  | 'kids_lessons'
  | 'islamic_events';

export type AnyContentRecord =
  | Surah
  | Ayah
  | Hadith
  | Dua
  | Masail
  | HajjStep
  | KidsLesson
  | IslamicEvent;

export interface City {
  id: string;
  name: string;
  nameUr: string;
  country: string;
  countryUr: string;
  lat: number;
  lng: number;
  timezone: string;
  defaultMethod?: CalculationMethodKey;
}

export interface UserPreferences {
  language: LanguageCode;
  city: City;
  fiqh: FiqhType;
  method: CalculationMethodKey;
  notificationsEnabled: boolean;
  prayerReminders: Record<PrayerName, boolean>;
  hijriOffsetOverride: number | null;
}

export interface QuranBookmark {
  surahNumber: number;
  ayahNumber: number;
  surahNameEn: string;
  surahNameAr: string;
  updatedAt: string;
}

export interface TrackerState {
  dailyPrayers: Record<string, Record<PrayerName, boolean>>;
  fastDates: string[];
  qazaCount: number;
  quranPagesRead: number;
  quranTotalPages: number;
  quranCurrentJuz: number;
  quranCurrentSurah: string;
}

export interface MosqueResult {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  address?: string;
  source: 'openstreetmap';
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export const STORAGE_KEYS = {
  PREFERENCES: 'noorwaqt.preferences.v1',
  BOOKMARKS: 'noorwaqt.quran.bookmarks.v1',
  CONTINUE_READING: 'noorwaqt.quran.continue.v1',
  DUA_FAVOURITES: 'noorwaqt.duas.favourites.v1',
  TRACKER: 'noorwaqt.tracker.v1',
  HAJJ_CHECKLIST: 'noorwaqt.hajj.checklist.v1',
  KIDS_PROGRESS: 'noorwaqt.kids.progress.v1',
  APP_SETTINGS_PREVIEW: 'noorwaqt.app_settings.preview.v1',
  CONTENT_STORE_PREVIEW: 'noorwaqt.content.preview.v1',
  AI_FLAGS_PREVIEW: 'noorwaqt.ai_flags.preview.v1',
  ADMIN_SESSION_PREVIEW: 'noorwaqt.admin.session.v1',
} as const;

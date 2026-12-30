import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import i18n from '../i18n';
import { DEFAULT_CITY } from '../lib/cities';
import { calculatePrayerSchedule, formatPrayerTime } from '../lib/prayer';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { DEFAULT_APP_SETTINGS } from '../data/placeholders';
import { fetchAppSettings } from '../services/settingsService';
import type {
  AppSettings,
  CalculationMethodKey,
  City,
  FiqhType,
  LanguageCode,
  PrayerName,
  UserPreferences,
} from '../types/database';

const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'en',
  city: DEFAULT_CITY,
  fiqh: 'hanafi',
  method: 'Karachi',
  notificationsEnabled: false,
  prayerReminders: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  hijriOffsetOverride: null,
};

interface AppSettingsContextValue {
  preferences: UserPreferences;
  appSettings: AppSettings;
  effectiveHijriOffset: number;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
  setCity: (city: City) => void;
  setFiqh: (fiqh: FiqhType) => void;
  setMethod: (method: CalculationMethodKey) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  togglePrayerReminder: (prayer: PrayerName) => void;
  setHijriOffsetOverride: (offset: number | null) => void;
  refreshAppSettings: () => Promise<void>;
  settingsModalOpen: boolean;
  setSettingsModalOpen: (open: boolean) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    const saved = readStorage<Partial<UserPreferences>>(STORAGE_KEYS.PREFERENCES, {});
    return {
      ...DEFAULT_PREFERENCES,
      ...saved,
      city: saved.city?.lat !== undefined ? saved.city : DEFAULT_CITY,
      prayerReminders: {
        ...DEFAULT_PREFERENCES.prayerReminders,
        ...(saved.prayerReminders ?? {}),
      },
    };
  });

  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const refreshAppSettings = useCallback(async () => {
    try {
      const next = await fetchAppSettings();
      setAppSettings(next);
    } catch {
      // keep existing settings
    }
  }, []);

  useEffect(() => {
    void refreshAppSettings();
  }, [refreshAppSettings]);

  // Keep <html lang> and dir synchronized with language selection.
  useEffect(() => {
    const lang = preferences.language;
    const dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    if (i18n.language !== lang) {
      void i18n.changeLanguage(lang);
    }
  }, [preferences.language]);

  // Persist user preferences locally.
  useEffect(() => {
    writeStorage(STORAGE_KEYS.PREFERENCES, preferences);
  }, [preferences]);

  // Optional gentle in-browser notification scheduler while app is open.
  useEffect(() => {
    if (!preferences.notificationsEnabled) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const timer = window.setInterval(() => {
      const now = new Date();
      const schedule = calculatePrayerSchedule(
        preferences.city,
        now,
        preferences.method,
        preferences.fiqh
      );
      const list: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      for (const name of list) {
        if (!preferences.prayerReminders[name]) continue;
        const diffMs = Math.abs(now.getTime() - schedule[name].getTime());
        if (diffMs < 30_000) {
          const storageKey = `noorwaqt.notified.${now.toDateString()}.${name}`;
          if (!readStorage<boolean>(storageKey, false)) {
            writeStorage(storageKey, true);
            new Notification(`NoorWaqt — ${name.toUpperCase()}`, {
              body: `${preferences.city.name} • ${formatPrayerTime(schedule[name], preferences.city.timezone)}`,
            });
          }
        }
      }
    }, 30_000);

    return () => window.clearInterval(timer);
  }, [preferences.city, preferences.fiqh, preferences.method, preferences.notificationsEnabled, preferences.prayerReminders]);

  const setLanguage = useCallback((language: LanguageCode) => {
    setPreferences((prev) => ({ ...prev, language }));
  }, []);

  const toggleLanguage = useCallback(() => {
    setPreferences((prev) => ({ ...prev, language: prev.language === 'en' ? 'ur' : 'en' }));
  }, []);

  const setCity = useCallback((city: City) => {
    setPreferences((prev) => ({
      ...prev,
      city,
      method: city.defaultMethod ?? prev.method,
    }));
  }, []);

  const setFiqh = useCallback((fiqh: FiqhType) => {
    setPreferences((prev) => ({ ...prev, fiqh }));
  }, []);

  const setMethod = useCallback((method: CalculationMethodKey) => {
    setPreferences((prev) => ({ ...prev, method }));
  }, []);

  const setNotificationsEnabled = useCallback((notificationsEnabled: boolean) => {
    setPreferences((prev) => ({ ...prev, notificationsEnabled }));
  }, []);

  const togglePrayerReminder = useCallback((prayer: PrayerName) => {
    setPreferences((prev) => ({
      ...prev,
      prayerReminders: {
        ...prev.prayerReminders,
        [prayer]: !prev.prayerReminders[prayer],
      },
    }));
  }, []);

  const setHijriOffsetOverride = useCallback((hijriOffsetOverride: number | null) => {
    setPreferences((prev) => ({ ...prev, hijriOffsetOverride }));
  }, []);

  const effectiveHijriOffset =
    preferences.hijriOffsetOverride !== null
      ? preferences.hijriOffsetOverride
      : appSettings.hijri_offset;

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      preferences,
      appSettings,
      effectiveHijriOffset,
      setLanguage,
      toggleLanguage,
      setCity,
      setFiqh,
      setMethod,
      setNotificationsEnabled,
      togglePrayerReminder,
      setHijriOffsetOverride,
      refreshAppSettings,
      settingsModalOpen,
      setSettingsModalOpen,
    }),
    [
      appSettings,
      effectiveHijriOffset,
      preferences,
      refreshAppSettings,
      setCity,
      setFiqh,
      setHijriOffsetOverride,
      setLanguage,
      setMethod,
      setNotificationsEnabled,
      settingsModalOpen,
      toggleLanguage,
      togglePrayerReminder,
    ]
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}

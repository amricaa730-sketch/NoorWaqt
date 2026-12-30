import { DEFAULT_APP_SETTINGS } from '../data/placeholders';
import { clampHijriOffset } from '../lib/hijri';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AppSettings } from '../types/database';

export async function fetchAppSettings(): Promise<AppSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('app_settings').select('*').eq('id', 1).single();
    if (error) {
      return DEFAULT_APP_SETTINGS;
    }
    return data as AppSettings;
  }
  return readStorage<AppSettings>(STORAGE_KEYS.APP_SETTINGS_PREVIEW, DEFAULT_APP_SETTINGS);
}

export async function updateAppSettings(patch: Partial<Pick<AppSettings, 'ai_enabled' | 'inheritance_enabled' | 'hijri_offset'>>): Promise<AppSettings> {
  const current = await fetchAppSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    hijri_offset: patch.hijri_offset !== undefined ? clampHijriOffset(patch.hijri_offset) : current.hijri_offset,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('app_settings')
      .upsert(next, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AppSettings;
  }

  writeStorage(STORAGE_KEYS.APP_SETTINGS_PREVIEW, next);
  return next;
}

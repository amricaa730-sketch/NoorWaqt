import { applyEditToRecord, filterPublicPublished, validateApproval, validatePublish } from '../lib/contentWorkflow';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { createInitialLocalStore, type LocalContentStore } from '../data/placeholders';
import type {
  AiFlag,
  AnyContentRecord,
  Ayah,
  ContentTableName,
  Dua,
  FiqhType,
  Hadith,
  HajjStep,
  IslamicEvent,
  KidsLesson,
  Masail,
  Surah,
} from '../types/database';

function loadLocalStore(): LocalContentStore {
  return readStorage<LocalContentStore>(STORAGE_KEYS.CONTENT_STORE_PREVIEW, createInitialLocalStore());
}

function saveLocalStore(store: LocalContentStore): void {
  writeStorage(STORAGE_KEYS.CONTENT_STORE_PREVIEW, store);
}

function genId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listRecords<T extends AnyContentRecord>(
  table: ContentTableName,
  options?: { includeUnpublished?: boolean }
): Promise<T[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from(table).select('*');
    if (!options?.includeUnpublished) {
      query = query.eq('status', 'published');
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as T[];
  }

  const store = loadLocalStore();
  const list = (store[table] ?? []) as unknown as T[];
  return options?.includeUnpublished ? list : filterPublicPublished(list);
}

export async function getSurahs(): Promise<Surah[]> {
  const rows = await listRecords<Surah>('surahs');
  return [...rows].sort((a, b) => a.number - b.number);
}

export async function getSurahAyahs(surahNumber: number): Promise<{ surah: Surah | null; ayahs: Ayah[] }> {
  const surahs = await getSurahs();
  const surah = surahs.find((s) => s.number === surahNumber) ?? null;
  if (!surah) return { surah: null, ayahs: [] };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('ayahs')
      .select('*')
      .eq('surah_id', surah.id)
      .eq('status', 'published')
      .order('number', { ascending: true });
    if (error) throw new Error(error.message);
    return { surah, ayahs: (data ?? []) as Ayah[] };
  }

  const allAyahs = await listRecords<Ayah>('ayahs');
  const ayahs = allAyahs
    .filter((a) => a.surah_id === surah.id || a.surah_number === surahNumber)
    .sort((a, b) => a.number - b.number);
  return { surah, ayahs };
}

export async function searchHadiths(query: string, bookFilter: string): Promise<Hadith[]> {
  const all = await listRecords<Hadith>('hadiths');
  const q = query.trim().toLowerCase();
  return all.filter((h) => {
    if (bookFilter && bookFilter !== 'all' && h.book !== bookFilter) return false;
    if (!q) return true;
    return (
      h.text_en.toLowerCase().includes(q) ||
      h.text_ur.toLowerCase().includes(q) ||
      h.narrator.toLowerCase().includes(q) ||
      h.hadith_number.toLowerCase().includes(q) ||
      h.book.toLowerCase().includes(q)
    );
  });
}

export async function getPublishedDuas(): Promise<Dua[]> {
  return listRecords<Dua>('duas');
}

export async function getPublishedMasail(fiqh: FiqhType | 'all', topic?: string): Promise<Masail[]> {
  const all = await listRecords<Masail>('masail');
  const normTopic = topic?.trim().toLowerCase() ?? '';
  return all.filter((m) => {
    const fiqhMatch = fiqh === 'all' || m.fiqh === fiqh || m.fiqh === 'all';
    if (!fiqhMatch) return false;
    if (!normTopic || normTopic === 'all') return true;
    return m.topic.toLowerCase().includes(normTopic);
  });
}

export async function getPublishedHajjSteps(): Promise<HajjStep[]> {
  const all = await listRecords<HajjStep>('hajj_steps');
  return [...all].sort((a, b) => a.step_order - b.step_order);
}

export async function getPublishedKidsLessons(): Promise<KidsLesson[]> {
  return listRecords<KidsLesson>('kids_lessons');
}

export async function getPublishedEvents(): Promise<IslamicEvent[]> {
  const all = await listRecords<IslamicEvent>('islamic_events');
  return [...all].sort((a, b) => a.hijri_month - b.hijri_month || a.hijri_day - b.hijri_day);
}

export async function createRecord<T extends AnyContentRecord>(
  table: ContentTableName,
  payload: Omit<T, 'id' | 'status' | 'reviewed_by' | 'reviewed_at' | 'created_at' | 'updated_at'>
): Promise<T> {
  const nowIso = new Date().toISOString();
  const record = {
    ...payload,
    id: genId(table),
    status: 'draft',
    reviewed_by: null,
    reviewed_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  } as T;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from(table).insert(record).select().single();
    if (error) throw new Error(error.message);
    return data as T;
  }

  const store = loadLocalStore();
  (store[table] as unknown as T[]).unshift(record);
  saveLocalStore(store);
  return record;
}

export async function updateRecord<T extends AnyContentRecord>(
  table: ContentTableName,
  id: string,
  updates: Partial<T>
): Promise<T> {
  if (isSupabaseConfigured && supabase) {
    const { data: existing, error: getErr } = await supabase.from(table).select('*').eq('id', id).single();
    if (getErr || !existing) throw new Error(getErr?.message ?? 'Record not found');
    const updated = applyEditToRecord(existing as T, updates);
    const { data, error } = await supabase.from(table).update(updated).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as T;
  }

  const store = loadLocalStore();
  const list = store[table] as unknown as T[];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Record not found');
  const updated = applyEditToRecord(list[idx], updates);
  list[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function approveRecord<T extends AnyContentRecord>(
  table: ContentTableName,
  id: string,
  sourceReference: string,
  reviewerName: string
): Promise<T> {
  const check = validateApproval({ source_reference: sourceReference, reviewed_by: reviewerName });
  if (!check.allowed) throw new Error(check.error);
  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from(table)
      .update({
        status: 'approved',
        source_reference: sourceReference.trim(),
        reviewed_by: reviewerName.trim(),
        reviewed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as T;
  }

  const store = loadLocalStore();
  const list = store[table] as unknown as T[];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Record not found');
  const updated = {
    ...list[idx],
    status: 'approved' as const,
    source_reference: sourceReference.trim(),
    reviewed_by: reviewerName.trim(),
    reviewed_at: nowIso,
    updated_at: nowIso,
  };
  list[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function publishRecord<T extends AnyContentRecord>(
  table: ContentTableName,
  id: string
): Promise<T> {
  const nowIso = new Date().toISOString();
  if (isSupabaseConfigured && supabase) {
    const { data: existing, error: getErr } = await supabase.from(table).select('*').eq('id', id).single();
    if (getErr || !existing) throw new Error(getErr?.message ?? 'Record not found');
    const check = validatePublish(existing as T);
    if (!check.allowed) throw new Error(check.error);
    const { data, error } = await supabase
      .from(table)
      .update({ status: 'published', updated_at: nowIso })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as T;
  }

  const store = loadLocalStore();
  const list = store[table] as unknown as T[];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Record not found');
  const check = validatePublish(list[idx]);
  if (!check.allowed) throw new Error(check.error);
  const updated = { ...list[idx], status: 'published' as const, updated_at: nowIso };
  list[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function unpublishRecord<T extends AnyContentRecord>(
  table: ContentTableName,
  id: string
): Promise<T> {
  const nowIso = new Date().toISOString();
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from(table)
      .update({ status: 'draft', updated_at: nowIso })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as T;
  }

  const store = loadLocalStore();
  const list = store[table] as unknown as T[];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Record not found');
  const updated = { ...list[idx], status: 'draft' as const, updated_at: nowIso };
  list[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function deleteRecord(table: ContentTableName, id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const store = loadLocalStore();
  const list = store[table] as unknown as { id: string }[];
  const next = list.filter((item) => item.id !== id);
  (store as unknown as Record<string, unknown>)[table] = next;
  saveLocalStore(store);
}

export async function getDashboardStats(): Promise<{
  totals: Record<ContentTableName, { total: number; draft: number; approved: number; published: number }>;
  pendingReviews: number;
  flaggedAiQueries: AiFlag[];
}> {
  const tables: ContentTableName[] = [
    'surahs',
    'ayahs',
    'hadiths',
    'duas',
    'masail',
    'hajj_steps',
    'kids_lessons',
    'islamic_events',
  ];

  const totals = {} as Record<ContentTableName, { total: number; draft: number; approved: number; published: number }>;
  let pendingReviews = 0;

  for (const table of tables) {
    const rows = await listRecords<AnyContentRecord>(table, { includeUnpublished: true });
    const draft = rows.filter((r) => r.status === 'draft').length;
    const approved = rows.filter((r) => r.status === 'approved').length;
    const published = rows.filter((r) => r.status === 'published').length;
    totals[table] = { total: rows.length, draft, approved, published };
    pendingReviews += draft + approved;
  }

  const flaggedAiQueries = await listAiFlags();
  return { totals, pendingReviews, flaggedAiQueries };
}

export async function listAiFlags(): Promise<AiFlag[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('ai_flags').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []) as AiFlag[];
  }
  return readStorage<AiFlag[]>(STORAGE_KEYS.AI_FLAGS_PREVIEW, []);
}

export async function addAiFlag(question: string, reason: string): Promise<void> {
  const flag: AiFlag = {
    id: genId('flag'),
    question: question.slice(0, 500),
    reason,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    await supabase.from('ai_flags').insert(flag);
    return;
  }

  const existing = readStorage<AiFlag[]>(STORAGE_KEYS.AI_FLAGS_PREVIEW, []);
  writeStorage(STORAGE_KEYS.AI_FLAGS_PREVIEW, [flag, ...existing].slice(0, 50));
}

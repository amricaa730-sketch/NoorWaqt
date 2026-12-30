import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';

export interface AdminSession {
  userId: string;
  email: string;
  displayName: string;
  isPreviewSession: boolean;
}

export async function getActiveAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('user_id, display_name')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      return null;
    }

    return {
      userId: data.user.id,
      email: data.user.email ?? '',
      displayName: adminRow.display_name,
      isPreviewSession: false,
    };
  }

  return readStorage<AdminSession | null>(STORAGE_KEYS.ADMIN_SESSION_PREVIEW, null);
}

export async function signInAdminStep1(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  requiresMfa?: boolean;
  factorId?: string;
  challengeId?: string;
  error?: string;
  session?: AdminSession;
}> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    return { ok: false, error: 'Please enter both email and password.' };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Invalid email or password.' };
    }

    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('user_id, display_name')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      return { ok: false, error: 'This account is not authorized as a NoorWaqt admin.' };
    }

    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totp = factors?.totp?.find((f) => f.status === 'verified');
    if (totp) {
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: totp.id,
      });
      if (chErr || !challenge) {
        return { ok: false, error: 'Unable to initiate two-factor verification.' };
      }
      return {
        ok: true,
        requiresMfa: true,
        factorId: totp.id,
        challengeId: challenge.id,
      };
    }

    return {
      ok: true,
      requiresMfa: false,
      session: {
        userId: data.user.id,
        email: data.user.email ?? trimmedEmail,
        displayName: adminRow.display_name,
        isPreviewSession: false,
      },
    };
  }

  // When Supabase is not configured in this environment, do NOT accept fake hardcoded passwords.
  return {
    ok: false,
    error:
      'Supabase authentication is not configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to sign in with an admin account and TOTP two-factor authentication.',
  };
}

export async function verifyAdminMfa(
  factorId: string,
  challengeId: string,
  code: string
): Promise<{ ok: boolean; error?: string; session?: AdminSession }> {
  if (!/^\d{6}$/.test(code.trim())) {
    return { ok: false, error: 'Enter the 6-digit verification code.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase authentication is not configured.' };
  }

  const { error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId,
    code: code.trim(),
  });

  if (error) {
    return { ok: false, error: 'Invalid verification code. Please try again.' };
  }

  const session = await getActiveAdminSession();
  if (!session) {
    return { ok: false, error: 'Admin verification failed.' };
  }
  return { ok: true, session };
}

export async function enterUnconfiguredPreviewSession(): Promise<AdminSession | null> {
  // Allowed strictly when Supabase is unconfigured so the reviewer portal UI can be inspected locally.
  if (isSupabaseConfigured) return null;
  const session: AdminSession = {
    userId: 'local-preview',
    email: 'local-preview@noorwaqt.invalid',
    displayName: 'Local Preview Reviewer',
    isPreviewSession: true,
  };
  writeStorage(STORAGE_KEYS.ADMIN_SESSION_PREVIEW, session);
  return session;
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  removeStorage(STORAGE_KEYS.ADMIN_SESSION_PREVIEW);
}

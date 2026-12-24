import { supabase } from '@/lib/supabase';
import { failureKind, failureMessages, isTransientFailure } from '@/lib/network';

export type PrivacySettings = {
  user_id: string;
  show_city: boolean;
  show_avatar: boolean;
  allow_direct_messages: boolean;
  updated_at: string;
};

export type SavedSearch = {
  id: string;
  user_id: string;
  name: string;
  query: string;
  location_slug: string | null;
  specialization_slug: string | null;
  opportunity_path?: string | null;
  experience_required?: boolean | null;
  work_mode: 'on_site' | 'hybrid' | 'remote' | null;
  employment_type: 'full_time' | 'part_time' | 'internship' | 'freelance' | 'contract' | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ErrorContext = {
  route?: string;
  metadata?: Record<string, unknown>;
};

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  const friendly = failureMessages[failureKind(error)];
  if (friendly) return friendly;
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === 'string' && error.trim()) return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: { attempts?: number; delayMs?: number } = {},
) {
  const attempts = Math.max(1, options.attempts ?? 2);
  const delayMs = Math.max(0, options.delayMs ?? 350);
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientFailure(error)) throw error;
      if (attempt < attempts && delayMs > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, delayMs * attempt));
      }
    }
  }

  throw lastError;
}

let lastErrorLogAt = 0;
export async function logClientError(error: unknown, context: ErrorContext = {}) {
  if (isTransientFailure(error) || Date.now() - lastErrorLogAt < 60000) return;
  lastErrorLogAt = Date.now();
  try {
    const { data } = await supabase.auth.getSession();
    const message = errorMessage(error);
    const stack = error instanceof Error ? error.stack ?? null : null;
    await supabase.from('client_errors').insert({
      user_id: data.session?.user.id ?? null,
      route: context.route ?? null,
      message: message.slice(0, 2000),
      stack: stack?.slice(0, 8000) ?? null,
      metadata: context.metadata ?? {},
    });
  } catch {
    // Error telemetry must never create a second user-facing failure.
  }
}

export async function createSavedSearch(input: {
  userId: string;
  name: string;
  query?: string;
  locationSlug?: string | null;
  specializationSlug?: string | null;
  workMode?: SavedSearch['work_mode'];
  employmentType?: SavedSearch['employment_type'];
  opportunityPath?: string | null;
  experienceRequired?: boolean | null;
}) {
  const { data, error } = await supabase
    .from('saved_searches')
    .insert({
      user_id: input.userId,
      name: input.name.trim().slice(0, 120),
      query: input.query?.trim().slice(0, 160) ?? '',
      location_slug: input.locationSlug ?? null,
      specialization_slug: input.specializationSlug ?? null,
      work_mode: input.workMode ?? null,
      employment_type: input.employmentType ?? null,
      opportunity_path: input.opportunityPath ?? null,
      experience_required: input.experienceRequired ?? null,
    })
    .select('id, user_id, name, query, location_slug, specialization_slug, work_mode, employment_type, is_active, created_at, updated_at')
    .single();
  if (error) throw error;
  return data as SavedSearch;
}

export async function listSavedSearches() {
  const { data, error } = await supabase
    .from('saved_searches')
    .select('id, user_id, name, query, location_slug, specialization_slug, work_mode, employment_type, is_active, created_at, updated_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SavedSearch[];
}

export async function setSavedSearchActive(searchId: string, isActive: boolean) {
  const { error } = await supabase
    .from('saved_searches')
    .update({ is_active: isActive })
    .eq('id', searchId);
  if (error) throw error;
}

export async function deleteSavedSearch(searchId: string) {
  const { error } = await supabase.from('saved_searches').delete().eq('id', searchId);
  if (error) throw error;
}

export async function getPrivacySettings() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const userId = authData.user?.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from('privacy_settings')
    .select('user_id, show_city, show_avatar, allow_direct_messages, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as PrivacySettings | null;
}

export async function updatePrivacySettings(
  userId: string,
  patch: Partial<Pick<PrivacySettings, 'show_city' | 'show_avatar' | 'allow_direct_messages'>>,
) {
  const { data, error } = await supabase
    .from('privacy_settings')
    .upsert({ user_id: userId, ...patch }, { onConflict: 'user_id' })
    .select('user_id, show_city, show_avatar, allow_direct_messages, updated_at')
    .single();
  if (error) throw error;
  return data as PrivacySettings;
}

export async function getMyDataExport() {
  const { data, error } = await supabase.rpc('get_my_data_export');
  if (error) throw error;
  return data;
}

export async function requestAccountDeletion() {
  const { data, error } = await supabase.rpc('request_account_deletion');
  if (error) throw error;
  return data;
}

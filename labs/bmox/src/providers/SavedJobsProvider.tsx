import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

type SavedJobsValue = { ids: Set<string>; ready: boolean; error: unknown; refresh: () => Promise<void>; toggle: (jobId: string) => Promise<void> };
const Context = createContext<SavedJobsValue | null>(null);

export function SavedJobsProvider({ children }: PropsWithChildren) {
  const { user, profile } = useAuth();
  const userId = user?.id;
  const [ids, setIds] = useState(new Set<string>());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const generation = useRef(0);
  const revision = useRef(0);
  const pending = useRef(new Set<string>());
  const allowed = profile?.account_type === 'candidate';
  const refresh = useCallback(async () => {
    if (!userId || !allowed || pending.current.size) return;
    const current = generation.current;
    const atRevision = revision.current;
    try {
      const result = await supabase.from('saved_jobs').select('job_id').eq('user_id', userId);
      if (current !== generation.current || atRevision !== revision.current) return;
      if (result.error) { setError(result.error); return; }
      setIds(new Set((result.data ?? []).map((row) => row.job_id as string)));
      setReady(true); setError(null);
    } catch (caught) { if (current === generation.current && atRevision === revision.current) setError(caught); }
  }, [allowed, userId]);
  useEffect(() => {
    generation.current += 1; setIds(new Set()); setReady(false); setError(null); pending.current.clear();
    void refresh();
    return () => { generation.current += 1; };
  }, [refresh]);
  const toggle = async (jobId: string) => {
    if (!userId || !allowed) throw new Error('Sign in with a candidate account to save opportunities.');
    if (pending.current.has(jobId)) return;
    pending.current.add(jobId);
    revision.current += 1;
    const current = generation.current;
    let wasSaved = ids.has(jobId);
    try {
      if (!ready) {
        const existing = await supabase.from('saved_jobs').select('job_id').eq('user_id', userId).eq('job_id', jobId).maybeSingle();
        if (existing.error) throw existing.error;
        wasSaved = Boolean(existing.data);
      }
      const result = wasSaved
        ? await supabase.from('saved_jobs').delete().eq('user_id', userId).eq('job_id', jobId)
        : await supabase.from('saved_jobs').upsert({ user_id: userId, job_id: jobId }, { onConflict: 'user_id,job_id', ignoreDuplicates: true });
      if (result.error) throw result.error;
      if (current !== generation.current) return;
      setIds((previous) => { const next = new Set(previous); if (wasSaved) next.delete(jobId); else next.add(jobId); return next; });
    } finally {
      if (current === generation.current) {
        pending.current.delete(jobId);
        if (!pending.current.size) void refresh();
      }
    }
  };
  return <Context.Provider value={{ ids, ready, error, refresh, toggle }}>{children}</Context.Provider>;
}

export function useSavedJobs() {
  const value = useContext(Context);
  if (!value) throw new Error('SavedJobsProvider is missing.');
  return value;
}

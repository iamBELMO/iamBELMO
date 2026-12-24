import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { getPlatformRole, type PlatformRole } from '@/lib/platformAdmin';

// No email allow-list, persisted admin flag, editable metadata or profile account
// type is trusted. Focus refreshes access; every server RPC checks it again.
export function usePlatformRole() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ userId: string | null; role: PlatformRole | null; loading: boolean; error: unknown; attempt: number }>(
    { userId: null, role: null, loading: false, error: null, attempt: -1 },
  );
  useFocusEffect(useCallback(() => {
    let active = true;
    setState({ userId, role: null, loading: Boolean(userId), error: null, attempt });
    if (userId) {
      void getPlatformRole().then(
        role => { if (active) setState({ userId, role, loading: false, error: null, attempt }); },
        error => { if (active) setState({ userId, role: null, loading: false, error, attempt }); },
      );
    }
    return () => { active = false; };
  }, [userId, attempt]));
  const current = state.userId === userId && state.attempt === attempt;
  return {
    role: current ? state.role : null,
    loading: Boolean(userId) && (!current || state.loading),
    error: current ? state.error : null,
    refresh: useCallback(() => setAttempt(value => value + 1), []),
  };
}

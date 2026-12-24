import { AppState, Platform } from 'react-native';

export function isForeground() {
  return Platform.OS === 'web'
    ? typeof document !== 'undefined' && document.visibilityState !== 'hidden'
    : AppState.currentState === 'active';
}

/** Reconcile after a device wakes or returns online; clean up on route blur. */
export function watchForeground(refresh: () => void, intervalMs = 30000) {
  const refreshIfVisible = () => { if (isForeground()) refresh(); };
  const subscription = AppState.addEventListener('change', refreshIfVisible);
  const timer = setInterval(refreshIfVisible, intervalMs);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('online', refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);
  }
  return () => {
    clearInterval(timer);
    subscription.remove();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.removeEventListener('online', refreshIfVisible);
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    }
  };
}

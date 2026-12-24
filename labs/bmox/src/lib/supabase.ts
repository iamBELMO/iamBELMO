import 'react-native-url-polyfill/auto';
import '@/lib/installStorage';

import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { createReliableFetch } from '@/lib/network';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
function getStorage() {
  try { return globalThis.localStorage; } catch { return undefined; }
}
const authStorage = getStorage();

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Missing Supabase configuration. Check your .env.local file.');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  global: { fetch: createReliableFetch(globalThis.fetch.bind(globalThis)) },
  auth: {
    ...(authStorage ? { storage: authStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    // Browser clients use Supabase's cross-tab Web Locks implementation.
    ...(Platform.OS !== 'web' ? { lock: processLock } : {}),
  },
});

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

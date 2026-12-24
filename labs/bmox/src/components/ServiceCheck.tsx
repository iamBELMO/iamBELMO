import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { Radius } from '@/constants/theme';
import { errorMessage } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { View } from 'react-native';

type Result = { label: string; ok: boolean; detail: string };
export function ServiceCheck() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const [running, setRunning] = useState(false); const [results, setResults] = useState<Result[]>([]); const guard = useRef(false);
  const run = async () => {
    if (guard.current) return; guard.current = true; setRunning(true); setResults([]);
    const checks = [
      { label: 'Account session', task: async () => { const result = await supabase.auth.getUser(); if (result.error) throw result.error; if (!result.data.user) throw new Error('Sign in again to continue.'); } },
      { label: 'Opportunity search', task: async () => { const result = await supabase.from('jobs').select('id').eq('status', 'active').limit(1); if (result.error) throw result.error; } },
      { label: 'Conversation access', task: async () => { const result = await supabase.from('messages').select('id').limit(1); if (result.error) throw result.error; } },
      { label: 'Message tools', task: async () => { const result = await supabase.rpc('get_unread_conversation_counts'); if (result.error) throw result.error; } },
    ];
    const values = await Promise.all(checks.map(async ({ label, task }) => {
      try { await task(); return { label, ok: true, detail: 'Connected' }; }
      catch (caught) { return { label, ok: false, detail: errorMessage(caught) }; }
    }));
    setResults(values); setRunning(false); guard.current = false;
  };
  return <View style={s.panel}><View style={s.header}><Ionicons name="pulse-outline" size={25} color={Colors.accentText} /><View style={{ flex: 1, gap: 5 }}><AppText variant="h3">Connection check</AppText><AppText variant="caption" tone="secondary">Check your session, search, and messaging connection.</AppText></View></View>
    {results.map((result) => <View key={result.label} style={s.row}><Ionicons name={result.ok ? 'checkmark-circle' : 'alert-circle-outline'} size={19} color={result.ok ? Colors.success : Colors.danger} /><View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong">{result.label}</AppText><AppText variant="caption" tone="secondary">{result.detail}</AppText></View></View>)}
    <AppButton label={running ? 'Checking connection…' : 'Check connection'} disabled={running} onPress={() => void run()} icon="refresh-outline" variant="outline" />
  </View>;
}
const useS = createThemedStyles(Colors => ({ panel: { padding: 23, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: 18, marginTop: 24 }, header: { flexDirection: 'row', alignItems: 'center', gap: 14 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.line } }));

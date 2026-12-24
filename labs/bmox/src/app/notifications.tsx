import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { IconButton } from '@/components/Buttons';
import { Notice, PageHeading } from '@/components/Experience';
import { EmptyState } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth } from '@/constants/theme';
import { watchForeground } from '@/lib/foreground';
import { listNotifications, markNotificationRead } from '@/lib/messaging';
import { errorMessage } from '@/lib/production';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Item = Awaited<ReturnType<typeof listNotifications>>[number];
const ICONS: Record<Item['type'], keyof typeof Ionicons.glyphMap> = { job_match: 'compass-outline', application_update: 'briefcase-outline', message: 'chatbubble-outline', profile_view: 'eye-outline', system: 'information-circle-outline' };
export default function NotificationsScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const [items, setItems] = useState<Item[]>([]); const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); const reload = useRef<() => void>(() => undefined); const pending = useRef(new Set<string>());
  useFocusEffect(useCallback(() => {
    let active = true; let running = false;
    const load = async () => {
      if (running) return; running = true; setLoading(true);
      try { const result = await listNotifications(); if (active) { setItems(result); setError(null); } }
      catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
    };
    reload.current = () => void load(); void load(); const stop = watchForeground(() => void load());
    return () => { active = false; stop(); reload.current = () => undefined; };
  }, []));
  const open = async (item: Item) => {
    if (pending.current.has(item.id)) return;
    if (!item.read_at) {
      pending.current.add(item.id);
      try { await markNotificationRead(item.id); setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, read_at: new Date().toISOString() } : entry)); }
      catch (caught) { setError(errorMessage(caught)); return; }
      finally { pending.current.delete(item.id); }
    }
    if (item.data?.market_order_id) router.push({ pathname: '/market/order', params: { id: item.data.market_order_id } });
    else if (item.data?.market_project_id) router.push({ pathname: '/market/project', params: { id: item.data.market_project_id } });
    else if (item.data?.application_id) router.push('/applications');
    else if (item.data?.conversation_id) router.push({ pathname: '/messages/[id]', params: { id: item.data.conversation_id } });
    else if (item.data?.job_id) router.push({ pathname: '/job/[id]', params: { id: item.data.job_id } });
  };
  return <SafeAreaView style={s.safe} edges={['top']}><ScrollView contentContainerStyle={s.scroll}><View style={s.content}>
    <View style={s.back}><IconButton icon={directionRtl ? 'arrow-forward' : 'arrow-back'} label="Go back" onPress={() => router.back()} /></View>
    <PageHeading label="STAY IN THE LOOP" title="Your latest updates." description="Conversations, applications, and opportunities. Together in one place." action={<IconButton icon="refresh-outline" label="Refresh notifications" onPress={() => reload.current()} />} />
    {error ? <Notice message={error} busy={loading} onRetry={() => reload.current()} /> : null}
    {loading && !items.length ? <ActivityIndicator color={Colors.accentText} style={s.loader} /> : null}
    <View style={s.list}>{items.map((item) => <Pressable accessibilityRole="button" key={item.id} onPress={() => void open(item)} style={({ pressed }) => [s.row, !item.read_at && s.unread, pressed && { opacity: 0.75 }]}>
      <View style={s.icon}><Ionicons name={ICONS[item.type] ?? 'information-circle-outline'} size={23} color={Colors.accentText} /></View>
      <View style={s.copy}><View style={s.title}><AppText variant="bodyStrong" style={{ flex: 1 }}>{item.title}</AppText>{!item.read_at ? <View style={s.dot} /> : null}</View><AppText variant="caption" tone="secondary">{item.body}</AppText><AppText variant="caption" tone="tertiary">{new Date(item.created_at).toLocaleString()}</AppText></View><Ionicons name={directionRtl ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
    </Pressable>)}</View>
    {!items.length && !loading && !error ? <EmptyState icon="notifications-outline" title="You are all caught up" description="Relevant jobs, messages, and application updates will appear here." /> : null}
  </View></ScrollView></SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({ safe: { flex: 1, backgroundColor: Colors.canvas }, scroll: { paddingHorizontal: 20, paddingBottom: 50 }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, back: { paddingTop: 16 }, list: { gap: 10 }, row: { padding: 20, borderWidth: 1, borderColor: Colors.line, borderRadius: 20, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', gap: 16 }, unread: { borderStartWidth: 3, borderStartColor: Colors.violet, backgroundColor: Colors.violetSoft }, icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }, copy: { flex: 1, gap: 5 }, title: { flexDirection: 'row', alignItems: 'center', gap: 8 }, dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.accentText }, loader: { margin: 40 } }));

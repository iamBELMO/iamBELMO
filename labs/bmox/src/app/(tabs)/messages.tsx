import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { IconButton } from '@/components/Buttons';
import { Notice, PageHeading, SearchField } from '@/components/Experience';
import { EmptyState } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth } from '@/constants/theme';
import { watchForeground } from '@/lib/foreground';
import { type ConversationSummary, listConversations } from '@/lib/messaging';
import { errorMessage } from '@/lib/production';
import { normalizeSearch } from '@/lib/search';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MessagesScreen() {
  const [galleryCollapsed,setGalleryCollapsed]=useState(false); const galleryTheme=useDesignTheme();

  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { user } = useAuth(); const { isRtl, language, translate } = usePreferences();
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const reload = useRef<() => void>(() => undefined);
  useFocusEffect(useCallback(() => {
    if (!user?.id) return;
    let active = true; let running = false;
    const load = async () => {
      if (running) return;
      running = true; setLoading(true);
      try { const data = await listConversations(user.id); if (active) { setItems(data); setLoaded(true); setError(null); } }
      catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
    };
    reload.current = () => void load(); void load();
    const stop = watchForeground(() => void load(), 20000);
    return () => { active = false; stop(); reload.current = () => undefined; };
  }, [user?.id]));
  const visible = useMemo(() => items.filter((item) => (!unreadOnly || (item.unreadCount ?? 0) > 0) && normalizeSearch(`${item.title} ${item.otherUserName} ${item.subtitle} ${item.lastMessage}`).includes(normalizeSearch(query))), [items, query, unreadOnly]);
  const unreadAvailable = items.every((item) => item.unreadCount !== null);
  const unread = items.reduce((count, item) => count + (item.unreadCount ?? 0), 0);
  return <SafeAreaView style={s.safe} edges={['top']}><GalleryHeader title={galleryTheme.isRtl?'الرسائل':'Inbox'} collapsed={galleryCollapsed}/><ScrollView scrollEventThrottle={32} onScroll={e=>setGalleryCollapsed(e.nativeEvent.contentOffset.y>100)} contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={loading && loaded} onRefresh={() => reload.current()} />}><View style={s.content}>
    <PageHeading label="GOOD CONVERSATIONS. REAL POSSIBILITIES." title="Your inbox." description="Keep every introduction and next step in one place." action={<IconButton icon="create-outline" label="Start a conversation" onPress={() => router.push('/network')} />} />
    <SearchField value={query} onChange={setQuery} placeholder="Search conversations" />
    <View style={[s.tabs, isRtl && s.rtl]}>{[false, true].map((unreadTab) => <Pressable accessibilityRole="tab" accessibilityState={{ selected: unreadOnly === unreadTab }} key={String(unreadTab)} disabled={unreadTab && !unreadAvailable} onPress={() => setUnreadOnly(unreadTab)} style={[s.tab, unreadOnly === unreadTab && s.activeTab]}><AppText variant="bodyStrong" tone={unreadOnly === unreadTab ? 'accent' : 'secondary'}>{unreadTab ? 'Unread' : 'All conversations'}</AppText>{unreadTab && unread > 0 ? <View style={s.count}><AppText variant="caption" tone="inverse">{unread}</AppText></View> : null}</Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel={translate('Refresh messages')} onPress={() => reload.current()} style={s.refresh}><Ionicons name="refresh-outline" size={20} color={Colors.accentText} /></Pressable></View>
    {error ? <Notice message={error} onRetry={() => reload.current()} busy={loading} /> : null}
    {!unreadAvailable ? <Notice kind="info" message="Unread counts are temporarily unavailable. Your conversations are still available." /> : null}
    {loading && !loaded ? <View style={s.loading}><ActivityIndicator color={Colors.accentText} /><AppText tone="secondary">Loading conversations…</AppText></View> : <View style={s.list}>
      {visible.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/messages/[id]', params: { id: item.id, title: item.title } })} style={({ pressed }) => [s.row, isRtl && s.rtl, (item.unreadCount ?? 0) > 0 && s.unreadRow, pressed && { opacity: 0.75 }]}>
        <View style={s.avatar}><AppText variant="h3" tone="accent">{item.otherUserInitials || 'B'}</AppText></View><View style={s.copy}><View style={[s.titleRow, isRtl && s.rtl]}><AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{item.title}</AppText><AppText variant="caption" tone="tertiary">{item.lastMessageAt ? new Date(item.lastMessageAt).toLocaleDateString(language === 'ar' ? 'ar-JO' : 'en-GB', { day: 'numeric', month: 'short' }) : ''}</AppText></View><AppText variant="caption" tone="accent" numberOfLines={1}>{item.subtitle}</AppText><View style={[s.titleRow, isRtl && s.rtl]}><AppText variant="body" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>{item.lastMessage}</AppText>{(item.unreadCount ?? 0) > 0 ? <View style={s.dot} /> : null}</View></View>
      </Pressable>)}
    </View>}
    {loaded && !visible.length && !error ? <EmptyState icon="chatbubbles-outline" title={query || unreadOnly ? 'No conversations match.' : 'Your next conversation starts here.'} description={query || unreadOnly ? 'Try another name or show all conversations.' : 'Explore professionals or contact a company from an opportunity.'} /> : null}
    <View style={s.footer}><Ionicons name="lock-closed-outline" size={16} color={Colors.textTertiary} /><AppText variant="caption" tone="tertiary">Private to the members of each conversation.</AppText></View>
  </View></ScrollView></SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({ safe: { flex: 1, backgroundColor: Colors.canvas }, scroll: { paddingHorizontal: 20, paddingBottom: 50 }, content: { maxWidth: ContentWidth, width: '100%', alignSelf: 'center' }, tabs: { flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 16, borderBottomWidth: 1, borderBottomColor: Colors.line }, tab: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: Colors.violet }, count: { backgroundColor: Colors.violet, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 12 }, refresh: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginStart: 'auto' }, loading: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 14 }, list: { marginTop: 20, borderRadius: 0, overflow: 'hidden' }, row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 96, paddingVertical: 16, paddingHorizontal: 0, backgroundColor: Colors.canvas, borderBottomWidth: 1, borderBottomColor: Colors.line }, unreadRow: { backgroundColor: Colors.violetSoft }, avatar: { width: 52, height: 56, borderRadius: 12, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 5 }, titleRow: { flexDirection: 'row', gap: 8, alignItems: 'center' }, dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.violet }, footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24 }, rtl: { flexDirection: 'row-reverse' } }));

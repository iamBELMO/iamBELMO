import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton, IconButton } from '@/components/Buttons';
import { Notice, PageHeading, SearchField } from '@/components/Experience';
import { EmptyState } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth } from '@/constants/theme';
import { type TalentProfile, listDiscoverableTalent } from '@/lib/companyPlatform';
import { startDirectConversation } from '@/lib/messaging';
import { errorMessage } from '@/lib/production';
import { normalizeSearch } from '@/lib/search';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NetworkScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { user } = useAuth(); const { isRtl } = usePreferences();
  const { width } = useWindowDimensions(); const wide = width >= 840;
  const [items, setItems] = useState<TalentProfile[]>([]); const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null); const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); const reload = useRef<() => void>(() => undefined); const connecting = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true; let running = false;
    const load = async () => {
      if (running) return; running = true; setLoading(true); setError(null);
      try { const data = await listDiscoverableTalent(); if (active) setItems(data.filter((person) => person.id !== user?.id)); }
      catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
    };
    reload.current = () => void load(); void load();
    return () => { active = false; reload.current = () => undefined; };
  }, [user?.id]));
  const visible = useMemo(() => {
    const words = normalizeSearch(query).split(' ').filter(Boolean);
    return items.filter((person) => {
      const haystack = normalizeSearch([person.name, person.headline, person.city, ...person.specializations, ...person.skills].join(' '));
      return words.every((word) => haystack.includes(word));
    });
  }, [items, query]);
  const connect = async (person: TalentProfile) => {
    if (connecting.current) return; connecting.current = true; setBusyId(person.id); setError(null);
    try { const id = await startDirectConversation(person.id); router.push({ pathname: '/messages/[id]', params: { id, title: person.name } }); }
    catch (caught) { setError(errorMessage(caught)); } finally { connecting.current = false; setBusyId(null); }
  };
  return <SafeAreaView style={s.safe} edges={['top']}><ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled"><View style={s.content}>
    <View style={s.back}><IconButton label="Go back" icon={directionRtl ? 'arrow-forward' : 'arrow-back'} onPress={() => router.back()} /></View>
    <PageHeading label="THE BMOX NETWORK" title="Good people. Shared ambition." description="Meet professionals who have chosen to share their work and start a conversation." />
    <SearchField value={query} onChange={setQuery} placeholder="Name, specialization, city, or skill" />
    {error ? <Notice message={error} busy={loading} onRetry={() => reload.current()} /> : null}
    <View style={[s.meta, isRtl && s.rtl]}><Ionicons name="people-outline" color={Colors.accentText} size={20} /><AppText variant="caption" tone="secondary">Profiles open to discovery</AppText>{loading ? <ActivityIndicator color={Colors.accentText} /> : <AppText variant="bodyStrong">{visible.length}</AppText>}</View>
    <View style={[s.grid, wide && s.gridWide]}>{visible.map((person) => <View key={person.id} style={[s.card, wide && s.cardWide]}>
      <View style={[s.top, isRtl && s.rtl]}><View style={s.avatar}><AppText variant="h3" tone="inverse">{person.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'B'}</AppText></View><View style={s.copy}><AppText variant="h3">{person.name}</AppText><AppText variant="caption" tone="secondary">{person.headline}</AppText></View></View>
      <View style={[s.location, isRtl && s.rtl]}><Ionicons name="location-outline" size={16} color={Colors.textTertiary} /><AppText variant="caption" tone="secondary">{person.city}</AppText></View>
      <View style={s.tags}>{[...new Set([...person.specializations, ...person.skills])].slice(0, 5).map((tag) => <View key={tag} style={s.tag}><AppText variant="caption" tone="secondary">{tag}</AppText></View>)}</View>
      <AppButton label={busyId === person.id ? 'Connecting…' : 'Start professional chat'} icon="chatbubble-outline" variant="outline" disabled={Boolean(busyId)} onPress={() => void connect(person)} />
    </View>)}</View>
    {!visible.length && !loading && !error ? <EmptyState icon="people-outline" title="No profiles found" description="Try another name, city, or skill. Only profiles with discovery enabled appear here." /> : null}
  </View></ScrollView></SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({ safe: { flex: 1, backgroundColor: Colors.canvas }, scroll: { paddingHorizontal: 20, paddingBottom: 50 }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, back: { paddingTop: 16 }, meta: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 22 }, grid: { gap: 16 }, gridWide: { flexDirection: 'row', flexWrap: 'wrap' }, card: { padding: 24, borderWidth: 1, borderColor: Colors.line, borderRadius: 24, backgroundColor: Colors.surface, gap: 17 }, cardWide: { width: '48.8%', flexGrow: 1, maxWidth: '50%' }, top: { flexDirection: 'row', gap: 14, alignItems: 'center' }, avatar: { width: 58, height: 58, backgroundColor: Colors.ink, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, gap: 4 }, location: { flexDirection: 'row', alignItems: 'center', gap: 7 }, tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, flex: 1 }, tag: { backgroundColor: Colors.surfaceMuted, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 }, rtl: { flexDirection: 'row-reverse' } }));

import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Alert } from '@/lib/alert';
import { ScreenHeader } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import {
  deleteSavedSearch,
  errorMessage,
  listSavedSearches,
  type SavedSearch,
  setSavedSearchActive,
} from '@/lib/production';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function describeSearch(search: SavedSearch) {
  const parts = [
    search.query || null,
    search.location_slug ? `Location: ${search.location_slug}` : null,
    search.specialization_slug ? `Field: ${search.specialization_slug}` : null,
    search.work_mode ? search.work_mode.replace('_', ' ') : null,
    search.employment_type ? search.employment_type.replace('_', ' ') : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'All live opportunities';
}

export default function SavedSearchesScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const [items, setItems] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listSavedSearches());
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to load your saved search alerts.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const toggle = async (search: SavedSearch, value: boolean) => {
    setWorkingId(search.id);
    setError(null);
    setItems((current) => current.map((item) => item.id === search.id ? { ...item, is_active: value } : item));
    try {
      await setSavedSearchActive(search.id, value);
    } catch (caught) {
      setItems((current) => current.map((item) => item.id === search.id ? { ...item, is_active: search.is_active } : item));
      setError(errorMessage(caught, 'Unable to update this search alert.'));
    } finally {
      setWorkingId(null);
    }
  };

  const remove = (search: SavedSearch) => Alert.alert(
    'Delete saved search?',
    `BMOX will stop watching for “${search.name}”.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setWorkingId(search.id);
          setError(null);
          try {
            await deleteSavedSearch(search.id);
            setItems((current) => current.filter((item) => item.id !== search.id));
          } catch (caught) {
            setError(errorMessage(caught, 'Unable to delete this search alert.'));
          } finally {
            setWorkingId(null);
          }
        },
      },
    ],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader eyebrow="AUTOMATED OPPORTUNITY WATCH" title="Saved search alerts" onBack={() => router.back()} />
          <View style={styles.intro}>
            <AppText variant="h1">BMOX watches while you focus.</AppText>
            <AppText variant="body" tone="secondary">Pause any watcher without deleting it, or remove alerts you no longer need.</AppText>
          </View>

          {error ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{error}</AppText></View> : null}

          {loading ? (
            <View style={styles.loading}><ActivityIndicator color={Colors.accentText} /><AppText variant="caption" tone="secondary">Loading your watchers…</AppText></View>
          ) : null}

          {!loading && items.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Ionicons name="notifications-outline" size={28} color={Colors.accentText} /></View>
              <AppText variant="h3">No saved searches yet</AppText>
              <AppText variant="body" tone="secondary" style={styles.emptyText}>Go to Discover, choose filters or a search phrase, then tap Save alert.</AppText>
              <Pressable onPress={() => router.replace('/(tabs)/discover')} style={styles.discoverButton}><AppText variant="button" tone="inverse">Open Discover</AppText></Pressable>
            </View>
          ) : null}

          <View style={styles.list}>
            {items.map((search) => (
              <View key={search.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardCopy}>
                    <AppText variant="bodyStrong">{search.name}</AppText>
                    <AppText variant="caption" tone="secondary">{describeSearch(search)}</AppText>
                  </View>
                  <Switch disabled={workingId === search.id} value={search.is_active} onValueChange={(value) => void toggle(search, value)} />
                </View>
                <View style={styles.cardBottom}>
                  <View style={[styles.status, search.is_active ? styles.statusActive : styles.statusPaused]}><AppText variant="caption" style={search.is_active ? styles.statusTextActive : styles.statusTextPaused}>{search.is_active ? 'Watching' : 'Paused'}</AppText></View>
                  <Pressable disabled={workingId === search.id} onPress={() => remove(search)} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                    {workingId === search.id ? <ActivityIndicator size="small" color={Colors.danger} /> : <Ionicons name="trash-outline" size={17} color={Colors.danger} />}
                    <AppText variant="caption" style={styles.deleteText}>Delete</AppText>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: 80 },
  content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' },
  intro: { gap: Space.sm, marginTop: Space.xl, marginBottom: Space.xl },
  list: { gap: Space.md },
  card: { gap: Space.lg, padding: Space.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  cardCopy: { flex: 1, gap: 4 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  status: { paddingHorizontal: Space.md, paddingVertical: 6, borderRadius: Radius.pill },
  statusActive: { backgroundColor: Colors.successSoft },
  statusPaused: { backgroundColor: Colors.surfaceMuted },
  statusTextActive: { color: Colors.success },
  statusTextPaused: { color: Colors.textSecondary },
  deleteButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Space.sm },
  deleteText: { color: Colors.danger },
  pressed: { opacity: 0.7 },
  loading: { alignItems: 'center', gap: Space.sm, paddingVertical: Space.xxxl },
  empty: { alignItems: 'center', gap: Space.md, padding: Space.xxxl, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.violetSoft },
  emptyText: { textAlign: 'center' },
  discoverButton: { marginTop: Space.sm, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.xl, borderRadius: Radius.md, backgroundColor: Colors.violet },
  errorBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm, marginBottom: Space.lg, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft },
  errorText: { flex: 1, color: Colors.danger },
}));

import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { IconButton } from '@/components/Buttons';
import { Notice, PageHeading } from '@/components/Experience';
import { JobCard } from '@/components/JobCard';
import { JobListSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius } from '@/constants/theme';
import { EMPTY_CAREER_PREFERENCES, getCareerPreferences, loadDatabaseJobs, rankJobsForPreferences, type CareerPreferences } from '@/lib/careerPlatform';
import { errorMessage } from '@/lib/production';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MatchesScreen() {
  const [galleryCollapsed,setGalleryCollapsed]=useState(false); const galleryTheme=useDesignTheme();

  const s = useS(); const {colors:Colors}=useDesignTheme();

  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]); const [preferences, setPreferences] = useState<CareerPreferences>(EMPTY_CAREER_PREFERENCES);
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [preferenceWarning, setPreferenceWarning] = useState(false);
  const reload = useRef<() => void>(() => undefined);
  useFocusEffect(useCallback(() => {
    let active = true; let running = false;
    const load = async () => {
      if (running) return; running = true; setLoading(true);
      try {
        const [all, prefs] = await Promise.all([loadDatabaseJobs(), getCareerPreferences().catch(() => null)]);
        if (active) { setJobs(rankJobsForPreferences(all, prefs ?? EMPTY_CAREER_PREFERENCES)); setPreferences(prefs ?? EMPTY_CAREER_PREFERENCES); setPreferenceWarning(!prefs); setError(null); }
      } catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
    };
    reload.current = () => void load(); void load();
    return () => { active = false; reload.current = () => undefined; };
  }, []));
  return <SafeAreaView style={s.safe} edges={['top']}><GalleryHeader title={galleryTheme.isRtl?'التطابقات':'Matches'} collapsed={galleryCollapsed}/><ScrollView scrollEventThrottle={32} onScroll={e=>setGalleryCollapsed(e.nativeEvent.contentOffset.y>100)} contentContainerStyle={s.scroll}><View style={s.content}>
    <PageHeading label="A DIRECTION THAT FITS" title="Closer to your next." description="Opportunities ordered by your chosen field and location. You decide what fits." action={<IconButton icon="options-outline" label="Edit preferences" onPress={() => router.push('/profile/preferences')} />} />
    <View style={s.explainer}><View style={s.icon}><Ionicons name="git-compare-outline" size={26} color={Colors.textSecondary} /></View><View style={{ flex: 1, gap: 6 }}><AppText variant="h3">Your preferences, made useful.</AppText><AppText variant="caption" tone="secondary">Suggestions reflect your selected field, distance, and relocation preference. They are not a hiring prediction.</AppText></View></View>
    {error ? <Notice message={error} onRetry={() => reload.current()} busy={loading} /> : null}
    {preferenceWarning ? <Notice kind="info" message="Personalization is unavailable. You can still search all roles." onRetry={() => reload.current()} /> : null}
    {loading && !jobs.length ? <JobListSkeleton /> : <View style={s.list}>{jobs.slice(0, 12).map((job) => <View key={job.id} style={s.item}><JobCard job={job} /><View style={s.reasons}>
      {job.specializationSlug && preferences.specialization_slugs.includes(job.specializationSlug) ? <AppText variant="caption" tone="accent">✓ Your selected field</AppText> : null}
      {job.workMode === 'Remote' ? <AppText variant="caption" tone="accent">Remote opportunity</AppText> : job.distanceKm != null ? <AppText variant="caption" tone="secondary">{job.distanceKm} km · approximate distance</AppText> : <AppText variant="caption" tone="secondary">Review the role and its requirements</AppText>}
    </View></View>)}</View>}
    {!loading && !error && !jobs.length ? <EmptyState icon="compass-outline" title="New opportunities will appear here." description="Set your preferences and check back as companies publish roles." /> : null}
  </View></ScrollView></SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({ safe: { flex: 1, backgroundColor: Colors.canvas }, scroll: { paddingHorizontal: 20, paddingBottom: 50 }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, explainer: { backgroundColor: Colors.canvas, paddingVertical: 24, borderBottomWidth: 1, borderColor: Colors.line, borderRadius: Radius.lg, flexDirection: 'row', alignItems: 'center', gap: 18 }, icon: { width: 54, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderRadius: 17 }, list: { gap: 22, marginTop: 24 }, item: { gap: 10 }, reasons: { flexDirection: 'row', gap: 15, flexWrap: 'wrap', paddingHorizontal: 12 } }));

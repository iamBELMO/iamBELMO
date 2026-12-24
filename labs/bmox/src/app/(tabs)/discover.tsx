import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { SpecializationPicker } from '@/components/SpecializationPicker';
import { matchesDiscipline } from '@/lib/academic';
import { specializationBySlug } from '@/data/platform';
import { AppButton, IconButton } from '@/components/Buttons';
import { Notice, PageHeading, SearchField } from '@/components/Experience';
import { JobCard } from '@/components/JobCard';
import { JobListSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius } from '@/constants/theme';
import { type CareerPreferences, EMPTY_CAREER_PREFERENCES, describePreference, getCareerPreferences, loadDatabaseJobs, rankJobsForPreferences } from '@/lib/careerPlatform';
import { watchForeground } from '@/lib/foreground';
import { createSavedSearch, errorMessage } from '@/lib/production';
import { jobMatchesQuery } from '@/lib/search';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useSavedJobs } from '@/providers/SavedJobsProvider';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const filters = ['All', 'Near me', 'My fields', 'Remote', 'Internships', 'University training', 'Paid training', 'New graduates', 'Student opportunities', 'Part-time', 'No experience required', 'Saved'];
export default function DiscoverScreen() {
  const [galleryCollapsed,setGalleryCollapsed]=useState(false); const galleryTheme=useDesignTheme();

  const { isRtl: directionRtl } = useDirectionTheme();

  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { user } = useAuth();
  const { isRtl, language, translate } = usePreferences();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const saved = useSavedJobs();
  const inbound = useLocalSearchParams<{query?:string}>(); const [query, setQuery] = useState(inbound.query || ''); useEffect(()=>{if(typeof inbound.query==='string')setQuery(inbound.query);},[inbound.query]);
  const searchQuery=useDeferredValue(query);
  const [field, setField] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [showDisciplines, setShowDisciplines] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [sort, setSort] = useState<'relevant' | 'newest'>('relevant');
  const [preferences, setPreferences] = useState<CareerPreferences>(EMPTY_CAREER_PREFERENCES);
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [isSavingSearch, setIsSavingSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const saveGuard = useRef(false);
  const reload = useRef<() => void>(() => undefined);
  useFocusEffect(useCallback(() => {
    let active = true;
    let running = false;
    const load = async () => {
      if (running) return;
      running = true; setIsLoading(true);
      // Preferences are independent: a failed RPC cannot take down the marketplace.
      const jobsTask = loadDatabaseJobs().then((jobs) => {
        if (active) { setAllJobs(jobs); setLoaded(true); setError(null); }
      }).catch((caught) => { if (active) setError(errorMessage(caught)); });
      const preferencesTask = getCareerPreferences().then((value) => {
        if (active) { setPreferences(value); setPreferenceError(null); }
      }).catch((caught) => { if (active) setPreferenceError(errorMessage(caught)); });
      await Promise.all([jobsTask, preferencesTask]);
      running = false;
      if (active) setIsLoading(false);
    };
    reload.current = () => { void load(); };
    void load();
    const stop = watchForeground(() => void load(), 120000);
    return () => { active = false; stop(); reload.current = () => undefined; };
  }, []));

  const visibleJobs = useMemo(() => {
    const ranked = rankJobsForPreferences(allJobs, preferences);
    const byId = new Map(ranked.map((job) => [job.id, job]));
    const jobs = sort === 'relevant' ? ranked : allJobs.map((job) => byId.get(job.id) ?? job);
    return jobs.filter((job) => jobMatchesQuery(job, searchQuery) && matchesDiscipline(job.specializationSlug, field, specialization) && (
      activeFilter === 'All' ||
      (activeFilter === 'Saved' && saved.ids.has(job.id)) ||
      (activeFilter === 'Near me' && (job.workMode === 'Remote' || (job.distanceKm != null && job.distanceKm <= preferences.radius_km))) ||
      (activeFilter === 'My fields' && Boolean(job.specializationSlug && preferences.specialization_slugs.includes(job.specializationSlug))) ||
      (activeFilter === 'Remote' && job.workMode === 'Remote') ||
      (activeFilter === 'Internships' && job.type === 'Internship') ||
      (activeFilter === 'University training' && job.opportunityPath === 'university_training') ||
      (activeFilter === 'Paid training' && job.opportunityPath === 'paid_training') ||
      (activeFilter === 'New graduates' && job.opportunityPath === 'graduate') ||
      (activeFilter === 'Student opportunities' && job.opportunityPath === 'student') ||
      (activeFilter === 'Part-time' && job.type === 'Part-time') ||
      (activeFilter === 'No experience required' && job.experienceRequired === false)
    ));
  }, [activeFilter, allJobs, preferences, searchQuery, saved.ids, sort, field, specialization]);

  const saveSearch = async () => {
    if (!user?.id || saveGuard.current || activeFilter === 'Saved' || (field && !specialization)) return;
    saveGuard.current = true;
    setIsSavingSearch(true); setSavedNotice(null);
    const name = query.trim() || (language === 'ar' ? specializationBySlug(specialization)?.nameAr : specializationBySlug(specialization)?.name) || (activeFilter === 'All' ? 'My BMOX search' : activeFilter);
    try {
      await createSavedSearch({
        opportunityPath: ({'University training':'university_training','Paid training':'paid_training','New graduates':'graduate','Student opportunities':'student'} as Record<string,string>)[activeFilter] ?? null,
        experienceRequired: activeFilter==='No experience required'?false:null, userId: user.id, name: name.length < 2 ? `${name} search` : name,
        query: query.trim(), locationSlug: activeFilter === 'Near me' ? preferences.location_slug : null,
        specializationSlug: specialization || (activeFilter === 'My fields' ? preferences.primary_specialization_slug : null),
        workMode: activeFilter === 'Remote' ? 'remote' : null, employmentType: activeFilter === 'Internships' ? 'internship' : activeFilter === 'Part-time' ? 'part_time' : null });
      setSavedNotice('Search alert saved. Manage your alerts from Settings.');
    } catch (caught) { setSavedNotice(errorMessage(caught)); }
    finally { saveGuard.current = false; setIsSavingSearch(false); }
  };
  const clearFilters = () => { setQuery(''); setActiveFilter('All'); setField(''); setSpecialization(''); setPageSize(20); };
  return <SafeAreaView style={s.safe} edges={['top']}><GalleryHeader title={galleryTheme.isRtl?'اكتشف':'Discover'} collapsed={galleryCollapsed}/>
    <ScrollView scrollEventThrottle={32} onScroll={e=>setGalleryCollapsed(e.nativeEvent.contentOffset.y>100)} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={isLoading && loaded} onRefresh={() => reload.current()} tintColor={Colors.accentText} />}>
      <View style={s.content}>
        <PageHeading label="THE OPPORTUNITY BOARD" title="Find what moves you." description="Real roles. Your skills. A better next step." action={<IconButton icon="settings-outline" label="Search preferences" onPress={() => router.push('/profile/preferences')} />} />
        <View style={[s.searchPanel, wide && s.searchPanelWide]}>
          <View style={s.searchMain}><SearchField value={query} onChange={(value) => { setQuery(value); setPageSize(20); }} placeholder="Role, company, discipline, skill, or city" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.filters, isRtl && s.rtl]}>
              {filters.map((filter) => <Pressable accessibilityRole="button" accessibilityState={{ selected: activeFilter === filter }} key={filter} onPress={() => { setActiveFilter(filter); setPageSize(20); }} style={[s.chip, activeFilter === filter && s.chipActive]}>
                <AppText variant="caption" style={activeFilter === filter ? s.chipTextActive : undefined}>{filter}</AppText>
                {filter === 'Saved' && saved.ready ? <AppText variant="caption" style={activeFilter === filter ? s.chipTextActive : undefined}>{saved.ids.size}</AppText> : null}
              </Pressable>)}
            </ScrollView>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/assistant')} style={[s.concierge, !wide && s.conciergeMobile]}>
            <Ionicons name="compass-outline" size={26} color="#DDEAAD" /><View style={{ flex: 1 }}><AppText variant="bodyStrong" tone="inverse">Need a direction?</AppText><AppText variant="caption" style={{ color: '#B9CDCD' }}>Try the career concierge</AppText></View><Ionicons name={directionRtl ? 'arrow-back' : 'arrow-forward'} size={19} color="#DDEAAD" />
          </Pressable>
        </View>
        <View style={{ marginVertical: 14, gap: 12 }}>
          <AppButton label={showDisciplines ? 'Close discipline filters' : 'Browse university disciplines'} icon="school-outline" variant="outline" onPress={() => setShowDisciplines((value) => !value)} />
          {(field || specialization) && <View style={{ gap: 8 }}><AppText variant="caption" tone="accent">{language === 'ar' ? specializationBySlug(specialization)?.nameAr ?? 'فلتر المجال مفعّل' : specializationBySlug(specialization)?.name ?? 'Field filter active'}</AppText><AppButton label="Clear discipline filter" variant="outline" onPress={() => { setField(''); setSpecialization(''); setPageSize(20); }} /></View>}
          {showDisciplines && <SpecializationPicker field={field} onFieldChange={(slug) => { setField(slug); setSpecialization(''); setPageSize(20); }} selected={specialization ? [specialization] : []} onToggle={(slug) => { setSpecialization((current) => current === slug ? '' : slug); setPageSize(20); }} />}
          {field && !specialization ? <AppText variant="caption" tone="secondary">Choose a specialization to save a discipline alert.</AppText> : null}
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/profile/preferences')} style={[s.preferences, isRtl && s.rtl]}>
          <Ionicons name="navigate-outline" size={17} color={Colors.accentText} /><AppText variant="caption" tone="secondary" style={{ flex: 1 }}>{describePreference(preferences, language)}</AppText><AppText variant="caption" tone="accent">Edit</AppText>
        </Pressable>
        {error ? <Notice message={error} onRetry={() => reload.current()} busy={isLoading} /> : null}
        {preferenceError ? <Notice kind="info" message={`${translate('Personalization is unavailable. You can still search all roles.')} ${translate(preferenceError)}`} onRetry={() => reload.current()} busy={isLoading} /> : null}
        {activeFilter === 'Saved' && saved.error ? <Notice message={errorMessage(saved.error)} onRetry={() => { void saved.refresh(); }} /> : null}
        {savedNotice ? <Notice kind="info" message={savedNotice} /> : null}
        <View style={[s.resultsHeader, isRtl && s.rtl]}>
          <View><AppText variant="h3">{loaded ? `${visibleJobs.length} ${translate('opportunities')}` : translate('Opportunities')}</AppText><Pressable accessibilityRole="button" onPress={() => setSort(sort === 'newest' ? 'relevant' : 'newest')} style={s.sort}><AppText variant="caption" tone="secondary">{sort === 'relevant' ? 'By your preferences' : 'Newest first'}</AppText><Ionicons name="swap-vertical" size={13} color={Colors.textSecondary} /></Pressable></View>
          <AppButton label={isSavingSearch ? 'Saving…' : 'Save alert'} icon="notifications-outline" variant="outline" disabled={isSavingSearch || Boolean(field && !specialization) || activeFilter === 'Saved' || (activeFilter === 'Near me' && !preferences.location_slug) || (activeFilter === 'My fields' && !preferences.primary_specialization_slug)} onPress={() => void saveSearch()} style={s.alertButton} />
        </View>
        {isLoading && !loaded ? <JobListSkeleton /> : <View style={[s.grid, wide && s.gridWide]}>
          {visibleJobs.slice(0, pageSize).map((job) => <View key={job.id} style={[s.job, wide && s.jobWide]}><JobCard job={job} /></View>)}
        </View>}
        {!isLoading && loaded && visibleJobs.length === 0 && !error ? <View style={s.empty}><EmptyState icon="search-outline" title="A little room to explore." description="No roles match these filters. Try another skill, city, or work mode." /><AppButton label="Clear filters" variant="outline" onPress={clearFilters} /></View> : null}
        {visibleJobs.length > pageSize ? <AppButton label="Show more opportunities" variant="outline" onPress={() => setPageSize((value) => value + 20)} style={{ marginTop: 20 }} /> : null}
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({
  safe: { flex: 1, backgroundColor: Colors.canvas }, scroll: { paddingHorizontal: 20, paddingBottom: 50 }, content: { maxWidth: ContentWidth, alignSelf: 'center', width: '100%' }, searchPanel: { gap: 16 }, searchPanelWide: { flexDirection: 'row', alignItems: 'flex-start' }, searchMain: { flex: 1, minWidth: 0 }, filters: { gap: 7, paddingVertical: 14 }, chip: { minHeight: 42, paddingHorizontal: 15, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', gap: 7 }, chipActive: { backgroundColor: Colors.ink, borderColor: Colors.ink }, chipTextActive: { color: Colors.white }, concierge: { width: 260, minHeight: 72, padding: 20, borderRadius: Radius.lg, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.ink }, conciergeMobile: { width: '100%', minHeight: 72 }, preferences: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.line }, resultsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 22 }, sort: { minHeight: 30, flexDirection: 'row', gap: 5, alignItems: 'center' }, alertButton: { minHeight: 44, paddingHorizontal: 13 }, grid: { gap: 16 }, gridWide: { flexDirection: 'row', flexWrap: 'wrap' }, job: { width: '100%' }, jobWide: { width: '48.8%', flexGrow: 1, maxWidth: '100%' }, empty: { padding: 20, gap: 16, alignItems: 'center' }, rtl: { flexDirection: 'row-reverse' },
}));

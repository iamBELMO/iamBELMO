import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { SpecializationPicker } from '@/components/SpecializationPicker';
import { matchesDiscipline } from '@/lib/academic';
import { Alert } from '@/lib/alert';
import { AppButton, IconButton } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Notice, PageHeading } from '@/components/Experience';
import { errorMessage as readableError } from '@/lib/production';
import { AppText } from '@/components/Typography';
import { EmptyState } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import {
  CompanyJob,
  TalentProfile,
  listCompanyJobs,
  listDiscoverableTalent,
} from '@/lib/companyPlatform';
import { startJobConversation } from '@/lib/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function Metric({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return <View style={styles.metric}><View style={styles.metricIcon}><Ionicons name={icon} size={19} color={Colors.accentText} /></View><AppText variant="h2">{value}</AppText><AppText variant="caption" tone="secondary">{label}</AppText></View>;
}

function JobRow({ job, onOpen }: { job: CompanyJob; onOpen: () => void }) {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const applications = job.applications?.[0]?.count ?? 0;
  return <Pressable onPress={onOpen} style={({ pressed }) => [styles.jobRow, pressed && styles.pressed]}><View style={[styles.jobStatus, job.status === 'active' && styles.jobStatusActive]}><View style={styles.statusDot} /></View><View style={styles.jobCopy}><AppText variant="bodyStrong">{job.title}</AppText><AppText variant="caption" tone="secondary">{job.city || 'Jordan'} · {job.work_mode.replace('_', '-')} · {job.status}</AppText></View><View style={styles.applicationCount}><AppText variant="h3">{applications}</AppText><AppText variant="caption" tone="tertiary">applicants</AppText></View><Ionicons name={directionRtl ? 'chevron-back' : 'chevron-forward'} size={17} color={Colors.textTertiary} /></Pressable>;
}

function TalentCard({ candidate, onMessage }: { candidate: TalentProfile; onMessage: () => void }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const initials = candidate.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  return <View style={styles.talentCard}><View style={styles.talentTop}><View style={styles.avatar}><AppText variant="bodyStrong" tone="inverse">{initials || 'BX'}</AppText></View><View style={styles.talentCopy}><AppText variant="bodyStrong">{candidate.name}</AppText><AppText variant="caption" style={styles.talentHeadline}>{candidate.headline}</AppText><AppText variant="caption" tone="tertiary">{candidate.city}</AppText></View></View><View style={styles.tags}>{[...candidate.specializations, ...candidate.skills].slice(0, 5).map((item) => <View key={item} style={styles.tag}><AppText variant="caption" tone="secondary">{item}</AppText></View>)}</View><View style={styles.talentFooter}><View style={styles.discoverable}><Ionicons name="eye-outline" size={15} color={Colors.success} /><AppText variant="caption" style={styles.discoverableText}>Open to discovery</AppText></View><Pressable onPress={onMessage}><AppText variant="caption" style={styles.messageLink}>Message →</AppText></Pressable></View></View>;
}

export default function EmployerScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { companyWorkspace, profile, signOut, user } = useAuth(); const { language, translate } = usePreferences();
  const [jobs, setJobs] = useState<CompanyJob[]>([]); const [talent, setTalent] = useState<TalentProfile[]>([]); const [activeField, setActiveField] = useState(''); const [activeSpecialization, setActiveSpecialization] = useState<string | undefined>(); const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const reload = useRef<() => void>(() => undefined); const [loading, setLoading] = useState(true);
  const [jobsReady, setJobsReady] = useState(false); const [talentReady, setTalentReady] = useState(false);
  const connecting = useRef(false);
  useFocusEffect(useCallback(() => {
    if (!companyWorkspace?.id) return;
    let active = true; let running = false;
    const load = () => {
    if (running) return; running = true; setLoading(true); setErrorMessage(null);
    void Promise.allSettled([listCompanyJobs(companyWorkspace.id), listDiscoverableTalent()]).then(([roles, people]) => {
      running = false; if (!active) return;
      if (roles.status === 'fulfilled') { setJobs(roles.value); setJobsReady(true); }
      else setErrorMessage(readableError(roles.reason));
      if (people.status === 'fulfilled') { setTalent(people.value); setTalentReady(true); }
      else setErrorMessage(readableError(people.reason));
      setLoading(false);
    });
    };
    reload.current = load; load();
    return () => { active = false; reload.current = () => undefined; };
  }, [companyWorkspace?.id]));
  const visibleTalent = useMemo(() => talent.filter((candidate) => (!activeField && !activeSpecialization) || candidate.specializationSlugs.some((slug) => matchesDiscipline(slug, activeField, activeSpecialization))), [activeSpecialization, activeField, talent]);
  const activeJobs = jobs.filter((job) => job.status === 'active'); const applicants = jobs.reduce((total, job) => total + (job.applications?.[0]?.count ?? 0), 0);
  const handleSignOut = async () => { try { await signOut(); router.replace('/'); } catch (error) { Alert.alert(translate('Unable to sign out'), error instanceof Error ? error.message : translate('Please try again.')); } };
  const messageTalent = (candidate: TalentProfile) => {
    if (!activeJobs.length) {
      Alert.alert(translate('Publish a role first'), translate('Company-to-candidate conversations are tied to a real opportunity.'));
      return;
    }
    const choose = (offset: number) => Alert.alert(
      language === 'ar' ? `مراسلة ${candidate.name}` : `Message ${candidate.name}`,
      translate('Choose the opportunity this conversation is about.'),
      [
        ...activeJobs.slice(offset, offset + 2).map((job) => ({ text: job.title, onPress: () => {
          if (connecting.current) return; connecting.current = true;
          void startJobConversation(job.id, candidate.id).then((conversationId) => router.push({ pathname: '/messages/[id]', params: { id: conversationId, title: candidate.name } }))
            .catch((error) => setErrorMessage(readableError(error))).finally(() => { connecting.current = false; });
        } })),
        activeJobs.length > offset + 2 ? { text: translate('More opportunities'), onPress: () => choose(offset + 2) } : { text: translate('Cancel'), style: 'cancel' as const },
      ], { cancelable: true },
    );
    choose(0);
  };

  if (profile?.account_type !== 'company') return <SafeAreaView style={styles.safeArea}><View style={styles.center}><AppText variant="h2">Company account required.</AppText><AppButton label="Back to BMOX" onPress={() => router.replace('/')} /></View></SafeAreaView>;
  if (!companyWorkspace) return <SafeAreaView style={styles.safeArea}><View style={styles.setup}><BrandMark /><View style={styles.setupIcon}><Ionicons name="business-outline" size={32} color={Colors.accentText} /></View><AppText variant="h1" style={styles.centerText}>Your company workspace is one step away.</AppText><AppText variant="body" tone="secondary" style={styles.centerText}>Add your company identity before publishing opportunities or discovering talent.</AppText><AppButton label="Set up company" icon={directionRtl ? 'arrow-back' : 'arrow-forward'} onPress={() => router.push('/onboarding/company')} style={styles.setupButton} /><AppButton label="Sign out" variant="outline" onPress={handleSignOut} style={styles.setupButton} /></View></SafeAreaView>;

  return <SafeAreaView style={styles.safeArea} edges={['top']}><ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}><View style={styles.content}><View style={styles.header}><BrandMark compact /><View style={styles.headerActions}><LanguageToggle /><IconButton icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} /><IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} /></View></View>
    <AppButton label="Company page & verification" variant="outline" onPress={()=>router.push({pathname:'/company',params:{id:companyWorkspace!.id}})}/>
    <AppButton label={language === 'ar' ? 'سوق المشاريع · حلول جاهزة من أصحابها' : 'Project marketplace · Original work from its makers'} icon="storefront-outline" variant="outline" onPress={() => router.push('/marketplace')} style={{ marginTop: 14 }} />
    <PageHeading label="YOUR HIRING WORKSPACE" title={companyWorkspace.name} description="Meet the people who will move your work forward." />
    <AppButton label="Post opportunity" icon="add" onPress={() => router.push('/employer/jobs/new')} style={styles.postButton} />
    <View style={styles.metrics}><Metric icon="briefcase-outline" value={jobsReady ? activeJobs.length.toString() : '—'} label="Active roles" /><Metric icon="people-outline" value={jobsReady ? applicants.toString() : '—'} label="Applicants" /><Metric icon="sparkles-outline" value={talentReady ? visibleTalent.length.toString() : '—'} label="Relevant talent" /></View>
    {errorMessage ? <Notice message={errorMessage} busy={loading} onRetry={() => reload.current()} /> : null}
    {loading && !jobsReady ? <ActivityIndicator color={Colors.accentText} style={{ marginTop: 20 }} /> : null}
    <View style={styles.sectionHeader}><View><AppText variant="h2">Your opportunities</AppText><AppText variant="caption" tone="secondary">Publish, review applications, and open role conversations.</AppText></View><Pressable onPress={() => router.push('/employer/jobs/new')}><AppText variant="caption" style={styles.actionText}>Create role</AppText></Pressable></View>
    {jobs.length ? <View style={styles.jobList}>{jobs.slice(0, 6).map((job) => <JobRow key={job.id} job={job} onOpen={() => router.push({ pathname: '/employer/jobs/[id]/applications' as never, params: { id: job.id, title: job.title } })} />)}</View> : jobsReady ? <View style={styles.emptyRole}><EmptyState icon="briefcase-outline" title="No roles published" description="Create a precise opportunity and BMOX will alert matching candidates." /><AppButton label="Create first opportunity" icon="add" onPress={() => router.push('/employer/jobs/new')} /></View> : null}
    <View style={styles.sectionHeader}><View><AppText variant="h2">Discover talent by field</AppText><AppText variant="caption" tone="secondary">Only profiles that candidates made discoverable are shown.</AppText></View></View>
    <SpecializationPicker field={activeField} onFieldChange={(slug) => { setActiveField(slug); setActiveSpecialization(undefined); }} selected={activeSpecialization ? [activeSpecialization] : []} onToggle={(slug) => setActiveSpecialization((current) => current === slug ? undefined : slug)} />
    <View style={styles.talentList}>{visibleTalent.map((candidate) => <TalentCard key={candidate.id} candidate={candidate} onMessage={() => messageTalent(candidate)} />)}{!visibleTalent.length && talentReady ? <EmptyState icon="people-outline" title="No discoverable profiles in this filter" description="Try another specialization. Candidates appear here after choosing the field and enabling discoverability." /> : null}</View>
    <View style={styles.account}><AppText variant="caption" tone="tertiary">Signed in as {user?.email}</AppText><AppButton label="Sign out" variant="outline" icon="log-out-outline" onPress={handleSignOut} /></View>
  </View></ScrollView></SafeAreaView>;
}

const useStyles = createThemedStyles(Colors => ({ safeArea: { flex: 1, backgroundColor: Colors.canvas }, scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.lg, padding: Space.xl }, setup: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: Space.lg, padding: Space.xl }, setupIcon: { width: 74, height: 74, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.violetSoft, marginTop: Space.xl }, centerText: { textAlign: 'center' }, setupButton: { alignSelf: 'stretch' }, header: { paddingTop: Space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headerActions: { flexDirection: 'row', gap: Space.sm }, heading: { marginTop: Space.xxxl, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Space.lg }, eyebrow: { color: Colors.accentText }, postButton: { minHeight: 48, alignSelf: 'flex-start' }, metrics: { marginTop: Space.xxl, flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }, metric: { flex: 1, minWidth: 100, minHeight: 126, padding: Space.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: 4 }, metricIcon: { width: 34, height: 34, borderRadius: Radius.sm, backgroundColor: Colors.violetSoft, alignItems: 'center', justifyContent: 'center', marginBottom: Space.sm }, error: { marginTop: Space.lg, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm }, errorText: { color: Colors.danger, flex: 1 }, sectionHeader: { marginTop: Space.xxxl, marginBottom: Space.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }, actionText: { color: Colors.accentText, fontWeight: '700' }, jobList: { borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.lg, overflow: 'hidden' }, jobRow: { minHeight: 82, padding: Space.lg, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.line, flexDirection: 'row', alignItems: 'center', gap: Space.md }, jobStatus: { width: 12, height: 44, borderRadius: Radius.pill, backgroundColor: Colors.surfaceMuted, alignItems: 'center', paddingTop: 6 }, jobStatusActive: { backgroundColor: Colors.successSoft }, statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success }, jobCopy: { flex: 1, gap: 3 }, applicationCount: { alignItems: 'flex-end' }, pressed: { opacity: 0.78 }, emptyRole: { padding: Space.xl, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.lg, backgroundColor: Colors.surface }, fieldTabs: { gap: Space.sm }, fieldTab: { minHeight: 48, paddingHorizontal: 13, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', gap: 6 }, fieldTabActive: { backgroundColor: Colors.ink, borderColor: Colors.ink }, specializations: { marginTop: Space.md, flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }, talentList: { marginTop: Space.lg, gap: Space.md }, talentCard: { padding: Space.xl, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: Space.lg }, talentTop: { flexDirection: 'row', alignItems: 'center', gap: Space.md }, avatar: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.violet }, talentCopy: { flex: 1, gap: 2 }, talentHeadline: { color: Colors.accentText }, proof: { alignItems: 'flex-end' }, tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, tag: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: Radius.pill, backgroundColor: Colors.surfaceMuted }, talentFooter: { paddingTop: Space.md, borderTopWidth: 1, borderTopColor: Colors.line, flexDirection: 'row', justifyContent: 'space-between' }, discoverable: { flexDirection: 'row', alignItems: 'center', gap: 5 }, discoverableText: { color: Colors.success }, messageLink: { color: Colors.accentText, fontWeight: '700' }, account: { marginTop: Space.xxxl, gap: Space.md } }));

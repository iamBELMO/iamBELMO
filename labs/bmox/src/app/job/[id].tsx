import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { OpportunityTools } from '@/components/OpportunityTools';
import { PlatformField } from '@/components/PlatformUi';
import { readDraft,writeDraft } from '@/lib/workspace';
import { AppButton, IconButton } from '@/components/Buttons';
import { Notice } from '@/components/Experience';
import { AppText } from '@/components/Typography';
import { SkillChip } from '@/components/Ui';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { translateJob } from '@/lib/assistant';
import { loadDatabaseJob } from '@/lib/careerPlatform';
import { getJobContactEmail } from '@/lib/companyPlatform';
import { startJobConversation } from '@/lib/messaging';
import { supabase } from '@/lib/supabase';
import { errorMessage as readableError } from '@/lib/production';
import { useSavedJobs } from '@/providers/SavedJobsProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Translation = { title: string; description: string; responsibilities: string[]; requirements: string[] };

function Bullet({ children, rtl = false }: { children: string; rtl?: boolean }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return <View style={[styles.bulletRow, rtl && styles.rowReverse]}><View style={styles.bulletIcon}><Ionicons name="checkmark" size={13} color={Colors.success} /></View><AppText variant="body" tone="secondary" style={[styles.bulletText, rtl && styles.rtl]}>{children}</AppText></View>;
}

export default function JobDetailScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(); const { profile, user } = useAuth(); const { language, t } = usePreferences();
  const savedJobs = useSavedJobs(); const saved = savedJobs.ids.has(id);
  const [coverNote,setCoverNote]=useState('');
  const [draftFailed,setDraftFailed]=useState(false);
  useEffect(()=>{setCoverNote(user?.id?readDraft(user.id,id):'');},[user?.id,id]);
  const [job, setJob] = useState<Job | null>(null); const [applied, setApplied] = useState(false);
  const [isLoading, setIsLoading] = useState(true); const [isWorking, setIsWorking] = useState(false);
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [showTranslation, setShowTranslation] = useState(language === 'ar');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); const busy = useRef(false);
  useEffect(() => {
    let active = true; setIsLoading(true); setLoadError(null); setJob(null); setTranslation(null);
    loadDatabaseJob(id).then((found) => { if (active) setJob(found); })
      .catch((error) => { if (active) setLoadError(readableError(error)); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [id, attempt]);
  useEffect(() => {
    let active = true; setApplied(false);
    if (!user?.id || !id || profile?.account_type !== 'candidate') return;
    void supabase.from('applications').select('id').eq('candidate_id', user.id).eq('job_id', id).maybeSingle()
      .then(({ data, error }) => { if (!active) return; if (error) setErrorMessage(readableError(error)); else setApplied(Boolean(data)); });
    return () => { active = false; };
  }, [id, profile?.account_type, user?.id]);
  useEffect(() => {
    if (!job || !showTranslation || translation || language !== 'ar') return;
    let active = true;
    translateJob(job, 'ar').then((value) => { if (active) setTranslation(value); }).catch(() => { if (active) setShowTranslation(false); });
    return () => { active = false; };
  }, [job, language, showTranslation, translation]);
  const displayed = useMemo(() => showTranslation && translation ? translation : job ? { title: job.title, description: job.description, responsibilities: job.responsibilities, requirements: job.requirements } : null, [job, showTranslation, translation]);
  const work = async (action: () => Promise<void>) => {
    if (busy.current) return; busy.current = true; setIsWorking(true); setErrorMessage(null);
    try { await action(); } catch (error) { setErrorMessage(readableError(error)); }
    finally { busy.current = false; setIsWorking(false); }
  };
  const toggleTranslation = () => {
    if (!job || isWorking) return;
    if (showTranslation) { setShowTranslation(false); return; }
    if (translation) { setShowTranslation(true); return; }
    void work(async () => { setTranslation(await translateJob(job, 'ar')); setShowTranslation(true); });
  };
  const toggleSaved = () => { if (job && profile?.account_type === 'candidate') void work(() => savedJobs.toggle(job.id)); };
  const apply = () => {
    if (!job || !user?.id || profile?.account_type !== 'candidate' || applied) return;
    void work(async () => {
      const { error } = await supabase.from('applications').insert({ job_id: job.id, candidate_id: user.id, cover_note:coverNote.trim()||null });
      if (error && error.code !== '23505') throw error;
      setApplied(true);
      writeDraft(user.id,job.id,'');setCoverNote('');
      if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    });
  };
  const messageCompany = () => { if (job) void work(async () => {
    const conversationId = await startJobConversation(job.id);
    router.push({ pathname: '/messages/[id]', params: { id: conversationId, title: job.title } });
  }); };
  const emailCompany = () => { if (job) void work(async () => {
    const email = await getJobContactEmail(job.id);
    const subject = encodeURIComponent(`${job.title} — BMOX application`);
    const body = encodeURIComponent(`Hello ${job.company} team,\n\nI am contacting you regarding my application for ${job.title} through BMOX.\n\nBest regards,`);
    await Linking.openURL(`mailto:${email}?subject=${subject}&body=${body}`);
  }); };

  if (isLoading && !job) return <View style={styles.loading}><ActivityIndicator color={Colors.accentText} /><AppText variant="caption" tone="secondary">Loading opportunity…</AppText></View>;
  if (loadError) return <View style={styles.loading}><Notice message={loadError} onRetry={() => setAttempt((value) => value + 1)} /><AppButton label="Back to discover" variant="outline" onPress={() => router.replace('/(tabs)/discover')} /></View>;
  if (!job || !displayed) return <View style={styles.loading}><AppText variant="h2">Opportunity not found.</AppText><AppButton label="Back to discover" onPress={() => router.replace('/(tabs)/discover')} /></View>;
  const rtl = showTranslation && Boolean(translation);
  return <View style={styles.screen}><SafeAreaView style={styles.safeArea} edges={['top']}><View style={styles.header}><View style={styles.headerInner}><IconButton icon={directionRtl ? 'arrow-forward' : 'arrow-back'} label="Go back" onPress={() => router.back()} /><AppText variant="bodyStrong">Opportunity details</AppText>{profile?.account_type === 'candidate' ? <IconButton icon={saved ? 'bookmark' : 'bookmark-outline'} label={saved ? 'Remove saved job' : 'Save job'} onPress={toggleSaved} /> : <View style={{ width: 44 }} />}</View></View><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}><View style={styles.content}>
    <View style={styles.companyBlock}><View style={[styles.logo, { backgroundColor: job.companyColor }]}><AppText variant="h2" tone="inverse">{job.companyInitials}</AppText></View><View style={styles.companyNameRow}><AppText variant="bodyStrong">{job.company}</AppText>{job.verified ? <Ionicons name="checkmark-circle" size={16} color={Colors.success} /> : null}</View><AppText variant="h1" style={[styles.title, rtl && styles.rtl]}>{displayed.title}</AppText><View style={styles.locationRow}><Ionicons name="location-outline" size={15} color={Colors.textTertiary} /><AppText variant="caption" tone="secondary">{job.location} · {job.workMode}{job.distanceKm !== null && job.distanceKm !== undefined ? ` · ${job.distanceKm} km` : ''}</AppText></View><View style={styles.skillRow}>{job.skills.map((skill) => <SkillChip key={skill} label={skill} />)}</View><Pressable onPress={toggleTranslation} disabled={isWorking} style={styles.translateButton}><Ionicons name="language-outline" size={17} color={Colors.accentText} /><AppText variant="caption" style={styles.translateText}>{rtl ? t('showEnglish') : t('translateArabic')}</AppText>{isWorking ? <ActivityIndicator size="small" color={Colors.accentText} /> : null}</Pressable></View>
    <Notice kind={applied ? 'success' : 'info'} message={applied ? 'Application submitted. You can now contact the company by email.' : 'Review the role requirements and company details before applying.'} />
    <OpportunityTools job={job} />
    {profile?.account_type==='candidate'&&!applied?<View style={styles.section}><PlatformField placeholder="" label={language==='ar'?'رسالة التقديم (اختيارية)':'Application note (optional)'} value={coverNote} multiline onChangeText={value=>{const v=value.slice(0,3000);setCoverNote(v);if(user)setDraftFailed(!writeDraft(user.id,id,v));}}/><AppText variant="caption">{draftFailed?(language==='ar'?'تعذّر حفظ المسودة على هذا الجهاز.':'Draft could not be saved on this device.'):(language==='ar'?'المسودة محفوظة على هذا الجهاز؛ لا تُرسل قبل الضغط على التقديم.':'Draft stays on this device; it is not sent until you apply.')}</AppText></View>:null}
    {applied?<AppButton label={language==='ar'?'متابعة الطلب والمقابلات':'Track application & interviews'} variant="outline" onPress={()=>router.push('/applications')}/>:null}
    <View style={styles.summaryGrid}><View style={styles.summaryItem}><Ionicons name="briefcase-outline" size={19} color={Colors.accentText} /><AppText variant="caption" tone="tertiary">Job type</AppText><AppText variant="bodyStrong">{job.type}</AppText></View><View style={styles.summaryItem}><Ionicons name="wallet-outline" size={19} color={Colors.success} /><AppText variant="caption" tone="tertiary">Salary</AppText><AppText variant="bodyStrong">{job.salary}</AppText></View></View>
    <View style={styles.section}><AppText variant="h3" style={rtl && styles.rtl}>{rtl ? 'عن الوظيفة' : 'About the role'}</AppText><AppText variant="body" tone="secondary" style={rtl && styles.rtl}>{displayed.description}</AppText></View><View style={styles.section}><AppText variant="h3" style={rtl && styles.rtl}>{rtl ? 'المهام' : 'What you’ll do'}</AppText><View style={styles.bullets}>{displayed.responsibilities.map((item) => <Bullet key={item} rtl={rtl}>{item}</Bullet>)}</View></View><View style={styles.section}><AppText variant="h3" style={rtl && styles.rtl}>{rtl ? 'المتطلبات' : 'What you’ll bring'}</AppText><View style={styles.bullets}>{displayed.requirements.map((item) => <Bullet key={item} rtl={rtl}>{item}</Bullet>)}</View></View>
    <View style={styles.trustCard}><View style={styles.trustIcon}><Ionicons name="shield-checkmark" size={22} color={job.verified ? Colors.success : Colors.textTertiary} /></View><View style={styles.trustCopy}><AppText variant="bodyStrong">{job.verified ? 'Verified company' : 'Company not verified'}</AppText><AppText variant="caption" tone="secondary">BMOX keeps identity, application, and messaging permissions separated.</AppText></View></View>{errorMessage ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}
  </View></ScrollView><View style={styles.bottomBar}><View style={styles.bottomInner}>{profile?.account_type === 'candidate' ? <><AppButton label="BMOX chat" variant="outline" icon="chatbubble-outline" onPress={messageCompany} disabled={isWorking} style={styles.secondaryAction} /><AppButton label={applied ? 'Email company' : isWorking ? 'Please wait…' : 'Apply now'} icon={applied ? 'mail-outline' : 'arrow-forward'} onPress={applied ? emailCompany : apply} disabled={isWorking} style={styles.primaryAction} /></> : <AppButton label="Back to company workspace" icon={directionRtl ? 'arrow-back' : 'arrow-forward'} onPress={() => router.replace('/employer')} style={styles.primaryAction} />}</View></View></SafeAreaView></View>;
}

const useStyles = createThemedStyles(Colors => ({ screen: { flex: 1, backgroundColor: Colors.canvas }, safeArea: { flex: 1 }, loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.lg, backgroundColor: Colors.canvas, padding: Space.xl }, header: { backgroundColor: Colors.canvas, paddingHorizontal: Space.xl, paddingVertical: Space.md, borderBottomWidth: 1, borderBottomColor: Colors.line }, headerInner: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxxl }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, companyBlock: { alignItems: 'flex-start', paddingVertical: Space.xxxl, gap: 6 }, logo: { width: 68, height: 68, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: Space.md }, companyNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 }, title: { marginTop: 12, maxWidth: 800 }, locationRow: { marginTop: Space.sm, flexDirection: 'row', alignItems: 'center', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }, skillRow: { marginTop: Space.lg, flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }, translateButton: { marginTop: Space.lg, minHeight: 38, paddingHorizontal: 13, borderRadius: Radius.pill, backgroundColor: Colors.violetSoft, flexDirection: 'row', alignItems: 'center', gap: 6 }, translateText: { color: Colors.accentText, fontWeight: '700' }, matchCard: { padding: Space.xl, borderRadius: Radius.xl, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, gap: Space.xl }, matchTop: { flexDirection: 'row', gap: Space.md, alignItems: 'center' }, matchCopy: { flex: 1 }, matchEyebrow: { color: Colors.accentText }, insight: { padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.violetSoft, flexDirection: 'row', gap: Space.sm }, insightText: { flex: 1, color: Colors.textSecondary }, summaryGrid: { marginTop: Space.md, flexDirection: 'row', gap: Space.md }, summaryItem: { flex: 1, padding: Space.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: 4 }, section: { marginTop: Space.xxxl, gap: Space.md }, bullets: { gap: Space.md }, bulletRow: { flexDirection: 'row', gap: Space.md }, rowReverse: { flexDirection: 'row-reverse' }, bulletIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.successSoft }, bulletText: { flex: 1 }, rtl: { textAlign: 'right', writingDirection: 'rtl' }, trustCard: { marginTop: Space.xxxl, padding: Space.lg, borderRadius: Radius.lg, backgroundColor: Colors.successSoft, flexDirection: 'row', gap: Space.md }, trustIcon: { width: 42, height: 42, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }, trustCopy: { flex: 1, gap: 3 }, error: { marginTop: Space.lg, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm }, errorText: { color: Colors.danger, flex: 1 }, bottomBar: { paddingHorizontal: Space.xl, paddingVertical: Space.md, borderTopWidth: 1, borderTopColor: Colors.line, backgroundColor: Colors.surface }, bottomInner: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center', flexDirection: 'row', gap: Space.sm }, secondaryAction: { flex: 1 }, primaryAction: { flex: 1.25 } }));

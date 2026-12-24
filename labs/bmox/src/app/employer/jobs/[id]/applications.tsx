import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { ApplicantDetails } from '@/components/ApplicantDetails';
import { Alert } from '@/lib/alert';
import { AppButton, IconButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { EmptyState } from '@/components/PlatformUi';
import { Colors, ContentWidth, Radius, Space } from '@/constants/theme';
import {
  addApplicationNote,
  type ApplicationStage,
  getApplicationContactEmail,
  type JobApplication,
  listJobApplications,
  scheduleApplicationInterview,
  updateApplicationStage,
} from '@/lib/companyPlatform';
import { errorMessage, logClientError } from '@/lib/production';
import { startJobConversation } from '@/lib/messaging';
import { useAuth } from '@/providers/AuthProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const stages: ApplicationStage[] = [
  'submitted',
  'reviewing',
  'shortlisted',
  'interview',
  'offer',
  'hired',
  'rejected',
];

const stageColor = (stage: ApplicationStage) => {
  if (stage === 'hired' || stage === 'offer') return Colors.success;
  if (stage === 'rejected') return Colors.danger;
  if (stage === 'interview' || stage === 'shortlisted') return Colors.violet;
  return Colors.textSecondary;
};

export default function JobApplicationsScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const router = useRouter();
  const { profile, user } = useAuth();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ApplicationStage | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ id: string; mode: 'note' | 'interview' } | null>(null);
  const [stagePickerId, setStagePickerId] = useState<string | null>(null);
  const [noteBody, setNoteBody] = useState('');
  const [interviewTime, setInterviewTime] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      setApplications(await listJobApplications(id));
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to load applicants.'));
      void logClientError(caught, { route: 'employer.applications.load', metadata: { jobId: id } });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(
    () => filter === 'all' ? applications : applications.filter((item) => item.stage === filter),
    [applications, filter],
  );
  const counts = useMemo(
    () => applications.reduce<Record<string, number>>((result, item) => ({ ...result, [item.stage]: (result[item.stage] ?? 0) + 1 }), {}),
    [applications],
  );

  const changeStage = async (application: JobApplication, stage: ApplicationStage) => {
    setWorkingId(application.id);
    setError(null);
    try {
      await updateApplicationStage(application.id, stage);
      setApplications((items) => items.map((item) => item.id === application.id ? { ...item, stage } : item));
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to update application.'));
      void logClientError(caught, { route: 'employer.application.stage', metadata: { applicationId: application.id, stage } });
    } finally {
      setWorkingId(null);
    }
  };

  const chooseStage = (application: JobApplication) => {
    setStagePickerId((current) => current === application.id ? null : application.id);
  };

  const message = async (application: JobApplication) => {
    setWorkingId(application.id);
    setError(null);
    try {
      const conversationId = await startJobConversation(id, application.candidateId);
      router.push({ pathname: '/messages/[id]', params: { id: conversationId, title: application.candidateName } });
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to start conversation.'));
    } finally {
      setWorkingId(null);
    }
  };

  const emailCandidate = async (application: JobApplication) => {
    setWorkingId(application.id);
    setError(null);
    try {
      const email = await getApplicationContactEmail(application.id);
      const subject = encodeURIComponent(`${title || 'Opportunity'} — BMOX application`);
      const body = encodeURIComponent(`Hello ${application.candidateName},\n\nWe are contacting you regarding your application for ${title || 'our opportunity'} through BMOX.\n\nBest regards,`);
      await Linking.openURL(`mailto:${email}?subject=${subject}&body=${body}`);
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to open email.'));
    } finally {
      setWorkingId(null);
    }
  };

  const saveNote = async (application: JobApplication) => {
    if (!user) return;
    setWorkingId(application.id);
    setError(null);
    try {
      await addApplicationNote(application.id, user.id, noteBody);
      setNoteBody('');
      setEditor(null);
      Alert.alert('Private note saved', 'Only the hiring team can read this note.');
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to save note.'));
    } finally {
      setWorkingId(null);
    }
  };

  const saveInterview = async (application: JobApplication) => {
    if (!user) return;
    const parsed = new Date(interviewTime.trim().replace(' ', 'T') + ':00+03:00');
    if (!interviewTime.trim() || Number.isNaN(parsed.getTime())) {
      setError('Enter interview time like 2026-09-10 14:00.');
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setError('Interview time must be in the future.');
      return;
    }
    setWorkingId(application.id);
    setError(null);
    try {
      await scheduleApplicationInterview({
        applicationId: application.id,
        createdBy: user.id,
        startsAt: parsed.toISOString(),
        locationType: interviewLocation.trim().toLowerCase().startsWith('http') ? 'video' : 'onsite',
        locationText: interviewLocation,
      });
      await updateApplicationStage(application.id, 'interview');
      setApplications((items) => items.map((item) => item.id === application.id ? { ...item, stage: 'interview' } : item));
      setInterviewTime('');
      setInterviewLocation('');
      setEditor(null);
      Alert.alert('Interview scheduled', `Interview saved for ${parsed.toLocaleString()}.`);
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to schedule interview.'));
    } finally {
      setWorkingId(null);
    }
  };

  if (profile?.account_type !== 'company') {
    return <View style={styles.center}><AppText variant="h2">Company account required.</AppText><AppButton label="Back" onPress={() => router.replace('/')} /></View>;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}><View style={styles.headerInner}>
        <IconButton icon={directionRtl ? 'arrow-forward' : 'arrow-back'} label="Back" onPress={() => router.back()} />
        <View style={styles.headerCopy}><AppText variant="bodyStrong">Hiring pipeline</AppText><AppText variant="caption" tone="secondary" numberOfLines={1}>{title || 'Opportunity'}</AppText></View>
        <View style={styles.total}><AppText variant="h3">{applications.length}</AppText><AppText variant="caption" tone="tertiary">total</AppText></View>
      </View></View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}><AppText variant="eyebrow" style={styles.eyebrow}>PRODUCTION HIRING PIPELINE</AppText><AppText variant="h1" tone="inverse">Review applicants</AppText><AppText variant="body" style={styles.heroText}>Stages, private notes, interviews, email, CV, and secure chat in one workflow.</AppText></View>
            <View style={styles.heroIcon}><Ionicons name="people" size={28} color={Colors.accentText} /></View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <Pressable onPress={() => setFilter('all')} style={[styles.filter, filter === 'all' && styles.filterActive]}><AppText variant="caption" tone={filter === 'all' ? 'inverse' : 'secondary'}>All · {applications.length}</AppText></Pressable>
            {stages.map((stage) => <Pressable key={stage} onPress={() => setFilter(stage)} style={[styles.filter, filter === stage && styles.filterActive]}><AppText variant="caption" tone={filter === stage ? 'inverse' : 'secondary'}>{stage} · {counts[stage] ?? 0}</AppText></Pressable>)}
          </ScrollView>

          {error ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{error}</AppText></View> : null}
          {loading ? <View style={styles.loading}><ActivityIndicator color={Colors.accentText} /><AppText variant="caption" tone="secondary">Loading applicants…</AppText></View> : null}
          {!loading && !visible.length ? <EmptyState icon="people-outline" title="No applicants in this stage" description="New applications will appear here automatically." /> : null}

          <View style={styles.list}>
            {visible.map((application) => {
              const initials = application.candidateName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
              const noteOpen = editor?.id === application.id && editor.mode === 'note';
              const interviewOpen = editor?.id === application.id && editor.mode === 'interview';
              return (
                <View key={application.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={styles.avatar}><AppText variant="bodyStrong" tone="inverse">{initials || 'BX'}</AppText></View>
                    <View style={styles.person}><AppText variant="h3">{application.candidateName}</AppText><AppText variant="caption" style={styles.headline}>{application.headline}</AppText><AppText variant="caption" tone="tertiary">{application.city} · Applied {new Date(application.submittedAt).toLocaleDateString()}</AppText></View>
                    <View style={styles.proof}><AppText variant="h3">{application.proofScore}</AppText><AppText variant="caption" tone="tertiary">proof</AppText></View>
                  </View>

                  <Pressable onPress={() => chooseStage(application)} style={styles.stage}>
                    <View style={[styles.stageDot, { backgroundColor: stageColor(application.stage) }]} />
                    <AppText variant="caption" style={{ color: stageColor(application.stage) }}>{application.stage.replace('_', ' ')}</AppText>
                    <Ionicons name={stagePickerId === application.id ? 'chevron-up' : 'chevron-down'} size={15} color={Colors.textTertiary} />
                  </Pressable>

                  {stagePickerId === application.id ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stagePicker}>
                      {stages.map((stage) => <Pressable key={stage} disabled={workingId === application.id} onPress={() => { setStagePickerId(null); void changeStage(application, stage); }} style={[styles.stageChoice, application.stage === stage && styles.stageChoiceActive]}><AppText variant="caption" tone={application.stage === stage ? 'inverse' : 'secondary'}>{stage.replace('_', ' ')}</AppText></Pressable>)}
                    </ScrollView>
                  ) : null}

                  {application.coverNote ? <AppText variant="body" tone="secondary" numberOfLines={3}>{application.coverNote}</AppText> : null}

                  <View style={styles.actions}>
                    <AppButton label="Email" variant="outline" icon="mail-outline" disabled={workingId === application.id} onPress={() => void emailCandidate(application)} style={styles.action} />
                    <AppButton label="Chat" variant="outline" icon="chatbubble-outline" disabled={workingId === application.id} onPress={() => void message(application)} style={styles.action} />
                    <AppButton label={application.resumeUrl ? 'CV' : 'No CV'} variant="ghost" icon="document-text-outline" disabled={!application.resumeUrl} onPress={() => application.resumeUrl && void Linking.openURL(application.resumeUrl)} style={styles.action} />
                  </View>

                  <ApplicantDetails candidateId={application.candidateId} applicationId={application.id}/>
                  <View style={styles.opsRow}>
                    <Pressable onPress={() => { setEditor(noteOpen ? null : { id: application.id, mode: 'note' }); setError(null); }} style={styles.opsButton}><Ionicons name="document-text-outline" size={17} color={Colors.accentText} /><AppText variant="caption" style={styles.opsText}>Private note</AppText></Pressable>
                    <Pressable onPress={() => { setEditor(interviewOpen ? null : { id: application.id, mode: 'interview' }); setError(null); }} style={styles.opsButton}><Ionicons name="calendar-outline" size={17} color={Colors.accentText} /><AppText variant="caption" style={styles.opsText}>Interview</AppText></Pressable>
                  </View>

                  {noteOpen ? (
                    <View style={styles.editor}>
                      <AppText variant="caption" tone="secondary">Private hiring-team note</AppText>
                      <TextInput multiline value={noteBody} onChangeText={setNoteBody} placeholder="Evidence, follow-up, decision context…" placeholderTextColor={Colors.textTertiary} style={[styles.editorInput, styles.multiline]} />
                      <AppButton label={workingId === application.id ? 'Saving…' : 'Save private note'} disabled={workingId === application.id} onPress={() => void saveNote(application)} />
                    </View>
                  ) : null}

                  {interviewOpen ? (
                    <View style={styles.editor}>
                      <AppText variant="caption" tone="secondary">Jordan local time · YYYY-MM-DD HH:mm</AppText>
                      <TextInput value={interviewTime} onChangeText={setInterviewTime} placeholder="2026-09-10 14:00" placeholderTextColor={Colors.textTertiary} style={styles.editorInput} />
                      <TextInput value={interviewLocation} onChangeText={setInterviewLocation} placeholder="Office address or video URL" placeholderTextColor={Colors.textTertiary} style={styles.editorInput} />
                      <AppButton label={workingId === application.id ? 'Scheduling…' : 'Schedule 30-minute interview'} disabled={workingId === application.id} onPress={() => void saveInterview(application)} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.lg, padding: Space.xl, backgroundColor: Colors.canvas },
  header: { borderBottomWidth: 1, borderBottomColor: Colors.line, backgroundColor: Colors.surface, paddingHorizontal: Space.xl, paddingVertical: Space.md },
  headerInner: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Space.md },
  headerCopy: { flex: 1 }, total: { alignItems: 'flex-end' },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' },
  hero: { marginTop: Space.xxl, padding: Space.xl, borderRadius: Radius.xl, backgroundColor: Colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Space.lg },
  heroCopy: { flex: 1, gap: 5 }, heroText: { color: '#B6C1CF' }, heroIcon: { width: 58, height: 58, borderRadius: Radius.lg, backgroundColor: Colors.violetSoft, alignItems: 'center', justifyContent: 'center' }, eyebrow: { color: '#A98AFF' },
  filters: { paddingVertical: Space.lg, gap: Space.sm }, filter: { paddingHorizontal: 13, minHeight: 48, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' }, filterActive: { backgroundColor: Colors.violet, borderColor: Colors.violet },
  error: { padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm, marginBottom: Space.md }, errorText: { color: Colors.danger, flex: 1 }, loading: { padding: Space.xxxl, alignItems: 'center', gap: Space.sm },
  list: { gap: Space.md }, card: { padding: Space.xl, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: Space.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Space.md }, avatar: { width: 52, height: 52, borderRadius: 17, backgroundColor: Colors.violet, alignItems: 'center', justifyContent: 'center' }, person: { flex: 1, gap: 2 }, headline: { color: Colors.accentText }, proof: { alignItems: 'flex-end' },
  stage: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, minHeight: 48, borderRadius: Radius.pill, backgroundColor: Colors.surfaceMuted }, stageDot: { width: 7, height: 7, borderRadius: 4 }, stagePicker: { gap: 6 }, stageChoice: { minHeight: 48, paddingHorizontal: 10, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }, stageChoiceActive: { backgroundColor: Colors.violet, borderColor: Colors.violet },
  actions: { flexDirection: 'row', gap: Space.sm }, action: { flex: 1, minHeight: 46 },
  opsRow: { flexDirection: 'row', gap: Space.sm }, opsButton: { flex: 1, minHeight: 48, borderRadius: Radius.md, backgroundColor: Colors.violetSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, opsText: { color: Colors.accentText, fontWeight: '700' },
  editor: { padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted, gap: Space.sm }, editorInput: { minHeight: 48, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.lineStrong, backgroundColor: Colors.surface, paddingHorizontal: Space.md, color: Colors.text }, multiline: { minHeight: 92, paddingTop: Space.md, textAlignVertical: 'top' },
}));

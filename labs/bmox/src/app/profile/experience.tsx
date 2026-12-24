import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Alert } from '@/lib/alert';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { EmptyState, OptionChip, PlatformField, ScreenHeader } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import {
  WorkExperience,
  createWorkExperience,
  deleteWorkExperience,
  listWorkExperiences,
} from '@/lib/careerPlatform';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TYPES = [
  ['full_time', 'Full-time'], ['part_time', 'Part-time'], ['internship', 'Internship'],
  ['freelance', 'Freelance'], ['contract', 'Contract'],
] as const;

export default function ExperienceScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { user } = useAuth();
  const { translate } = usePreferences();
  const [items, setItems] = useState<WorkExperience[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<WorkExperience['employment_type']>('full_time');
  const [started, setStarted] = useState('');
  const [ended, setEnded] = useState('');
  const [current, setCurrent] = useState(false);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => listWorkExperiences().then(setItems).catch((error) => setErrorMessage(error instanceof Error ? error.message : 'Unable to load experience.')), []);
  useEffect(() => { void load(); }, [load]);

  const reset = () => { setTitle(''); setCompany(''); setLocation(''); setStarted(''); setEnded(''); setDescription(''); setCurrent(false); setType('full_time'); setShowForm(false); };
  const save = async () => {
    if (!user?.id) return;
    if (title.trim().length < 2 || company.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(started)) {
      setErrorMessage('Add a role, company, and start date in YYYY-MM-DD format.'); return;
    }
    if (!current && ended && !/^\d{4}-\d{2}-\d{2}$/.test(ended)) { setErrorMessage('End date must use YYYY-MM-DD.'); return; }
    setIsSaving(true); setErrorMessage(null);
    try {
      await createWorkExperience(user.id, { job_title: title.trim(), company_name: company.trim(), location_text: location.trim() || null, employment_type: type, started_on: started, ended_on: current ? null : ended || null, is_current: current, description: description.trim() });
      reset(); await load();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : 'Unable to save experience.'); }
    finally { setIsSaving(false); }
  };

  const remove = (id: string) => Alert.alert(translate('Remove experience?'), translate('This entry will be permanently removed.'), [
    { text: translate('Cancel'), style: 'cancel' },
    { text: translate('Remove'), style: 'destructive', onPress: () => deleteWorkExperience(id).then(load).catch((error) => setErrorMessage(error instanceof Error ? error.message : 'Unable to remove entry.')) },
  ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader eyebrow="CAREER TIMELINE" title="Work experience" onBack={() => router.back()} action={<AppButton label={showForm ? 'Close' : 'Add'} variant="ghost" onPress={() => setShowForm((value) => !value)} style={styles.headerButton} />} />
          {showForm ? (
            <View style={styles.formCard}>
              <AppText variant="h3">Add experience</AppText>
              <PlatformField label="Role title" value={title} onChangeText={setTitle} placeholder="AI Engineering Intern" />
              <PlatformField label="Company" value={company} onChangeText={setCompany} placeholder="Company name" />
              <PlatformField label="Location" value={location} onChangeText={setLocation} placeholder="Amman, Jordan or Remote" />
              <View style={styles.fieldGroup}><AppText variant="caption" tone="secondary">Employment type</AppText><View style={styles.chips}>{TYPES.map(([value, label]) => <OptionChip key={value} label={label} selected={type === value} onPress={() => setType(value)} />)}</View></View>
              <View style={styles.dateRow}><View style={styles.dateField}><PlatformField label="Started" value={started} onChangeText={setStarted} placeholder="2025-01-01" keyboardType="numbers-and-punctuation" /></View><View style={styles.dateField}><PlatformField label="Ended" value={ended} onChangeText={setEnded} placeholder="2025-06-30" keyboardType="numbers-and-punctuation" /></View></View>
              <View style={styles.switchRow}><View style={styles.switchCopy}><AppText variant="bodyStrong">I currently work here</AppText><AppText variant="caption" tone="secondary">No end date required.</AppText></View><Switch value={current} onValueChange={setCurrent} trackColor={{ false: Colors.lineStrong, true: Colors.violet }} /></View>
              <PlatformField label="Impact and responsibilities" value={description} onChangeText={setDescription} placeholder="What did you build, improve, or learn?" multiline />
              <AppButton label={isSaving ? 'Saving…' : 'Save experience'} icon="checkmark" disabled={isSaving} onPress={save} />
            </View>
          ) : null}
          {errorMessage ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}
          <View style={styles.sectionHeading}><AppText variant="h3">Your career timeline</AppText><AppText variant="caption" tone="secondary">Internships and freelance work count. Describe measurable outcomes.</AppText></View>
          {items.length ? <View style={styles.list}>{items.map((item) => <View key={item.id} style={styles.item}><View style={styles.timeline}><View style={styles.dot} /><View style={styles.line} /></View><View style={styles.itemCopy}><AppText variant="bodyStrong">{item.job_title}</AppText><AppText variant="caption" style={styles.company}>{item.company_name}</AppText><AppText variant="caption" tone="tertiary">{item.started_on} — {item.is_current ? 'Present' : item.ended_on ?? 'Not specified'}{item.location_text ? ` · ${item.location_text}` : ''}</AppText>{item.description ? <AppText variant="body" tone="secondary" style={styles.description}>{item.description}</AppText> : null}</View><Ionicons name="trash-outline" size={19} color={Colors.danger} onPress={() => remove(item.id)} /></View>)}</View> : <EmptyState icon="briefcase-outline" title="No experience added" description="Add roles, internships, freelance work, or volunteer experience." />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas }, scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' },
  headerButton: { minHeight: 48, paddingHorizontal: 14 }, formCard: { marginTop: Space.xl, padding: Space.xl, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: Space.lg }, fieldGroup: { gap: Space.sm }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }, dateRow: { flexDirection: 'row', gap: Space.md }, dateField: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.lg }, switchCopy: { flex: 1, gap: 2 }, error: { marginTop: Space.md, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm }, errorText: { color: Colors.danger, flex: 1 }, sectionHeading: { marginTop: Space.xxxl, marginBottom: Space.md, gap: 3 }, list: { gap: Space.md }, item: { padding: Space.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, flexDirection: 'row', gap: Space.md }, timeline: { width: 18, alignItems: 'center' }, dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.violet }, line: { flex: 1, width: 2, marginTop: 5, backgroundColor: Colors.violetSoft }, itemCopy: { flex: 1, gap: 3 }, company: { color: Colors.accentText }, description: { marginTop: Space.sm },
}));

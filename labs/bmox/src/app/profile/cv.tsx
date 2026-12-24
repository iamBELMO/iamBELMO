import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Alert } from '@/lib/alert';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { EmptyState, ScreenHeader } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import {
  CandidateResume,
  createResumeDownloadUrl,
  deleteCandidateResume,
  listCandidateResumes,
  uploadCandidateResume,
} from '@/lib/careerPlatform';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export default function CvScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { user } = useAuth();
  const { translate } = usePreferences();
  const [items, setItems] = useState<CandidateResume[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listCandidateResumes());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your CV.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const chooseFile = async () => {
    if (!user?.id || isBusy) return;
    setErrorMessage(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled) return;
    setIsBusy(true);
    try {
      await uploadCandidateResume(user.id, result.assets[0]);
      await load();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to upload this CV.');
    } finally {
      setIsBusy(false);
    }
  };

  const openResume = async (resume: CandidateResume) => {
    try {
      await Linking.openURL(await createResumeDownloadUrl(resume.storage_path));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to open this CV.');
    }
  };

  const remove = (resume: CandidateResume) => {
    Alert.alert(translate('Remove CV?'), translate('The private file and its record will be permanently removed.'), [
      { text: translate('Cancel'), style: 'cancel' },
      {
        text: translate('Remove'),
        style: 'destructive',
        onPress: () => {
          setIsBusy(true);
          deleteCandidateResume(resume)
            .then(load)
            .catch((error) => setErrorMessage(error instanceof Error ? error.message : 'Unable to remove CV.'))
            .finally(() => setIsBusy(false));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader eyebrow="PRIVATE DOCUMENTS" title="CV & resume" onBack={() => router.back()} />
          <AppButton label="Create a resume from my profile" variant="outline" onPress={()=>router.push('/career-workspace')} />
          <View style={styles.uploadCard}>
            <View style={styles.uploadIcon}><Ionicons name="cloud-upload-outline" size={28} color={Colors.accentText} /></View>
            <AppText variant="h2">A recruiter-ready CV, always available.</AppText>
            <AppText variant="body" tone="secondary" style={styles.center}>
              Upload PDF, DOC, or DOCX. BMOX stores it privately and shares access only through authorized applications.
            </AppText>
            <AppButton
              label={isBusy ? 'Working…' : items.length ? 'Replace with a new CV' : 'Choose CV file'}
              icon="document-attach-outline"
              disabled={isBusy}
              onPress={chooseFile}
              style={styles.uploadButton}
            />
          </View>

          {errorMessage ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}

          <View style={styles.sectionHeading}>
            <AppText variant="h3">Your documents</AppText>
            <AppText variant="caption" tone="secondary">The newest upload becomes your primary CV.</AppText>
          </View>
          {items.length ? (
            <View style={styles.list}>
              {items.map((resume) => (
                <View key={resume.id} style={styles.resumeRow}>
                  <View style={styles.fileIcon}><Ionicons name="document-text-outline" size={22} color={Colors.accentText} /></View>
                  <Pressable style={styles.fileCopy} onPress={() => openResume(resume)}>
                    <AppText variant="bodyStrong" numberOfLines={1}>{resume.file_name}</AppText>
                    <AppText variant="caption" tone="secondary">{formatBytes(resume.size_bytes)} · {resume.is_primary ? 'Primary CV' : resume.label}</AppText>
                  </Pressable>
                  <Pressable hitSlop={10} onPress={() => remove(resume)}><Ionicons name="trash-outline" size={19} color={Colors.danger} /></Pressable>
                </View>
              ))}
            </View>
          ) : <EmptyState icon="document-outline" title="No CV uploaded" description="Add your CV once, then keep it updated as your experience grows." />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge },
  content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' },
  uploadCard: { marginTop: Space.xl, padding: Space.xxl, borderRadius: Radius.xl, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.lineStrong, backgroundColor: Colors.surface, alignItems: 'center', gap: Space.sm },
  uploadIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.violetSoft, alignItems: 'center', justifyContent: 'center', marginBottom: Space.sm },
  center: { textAlign: 'center', maxWidth: 430 },
  uploadButton: { marginTop: Space.md, alignSelf: 'stretch' },
  error: { marginTop: Space.md, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm },
  errorText: { color: Colors.danger, flex: 1 },
  sectionHeading: { marginTop: Space.xxxl, marginBottom: Space.md, gap: 3 },
  list: { borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.lg, overflow: 'hidden' },
  resumeRow: { minHeight: 76, padding: Space.lg, flexDirection: 'row', alignItems: 'center', gap: Space.md, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.line },
  fileIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.violetSoft },
  fileCopy: { flex: 1, gap: 3 },
}));

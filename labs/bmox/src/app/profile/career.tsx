import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { NavigationRow, ScreenHeader } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { describePreference, getCareerPreferences } from '@/lib/careerPlatform';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CareerProfileScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { language } = usePreferences();
  const [preferenceSummary, setPreferenceSummary] = useState('Not configured');

  useFocusEffect(
    useCallback(() => {
      getCareerPreferences()
        .then((value) => setPreferenceSummary(describePreference(value, language)))
        .catch(() => setPreferenceSummary('Complete setup'));
    }, [language]),
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader eyebrow="PROFESSIONAL IDENTITY" title="Career profile" onBack={() => router.back()} />

          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="finger-print-outline" size={27} color={Colors.white} />
            </View>
            <View style={styles.heroCopy}>
              <AppText variant="eyebrow" style={styles.heroEyebrow}>YOUR BMOX SIGNAL</AppText>
              <AppText variant="h2" tone="inverse">Everything a serious hiring team needs.</AppText>
              <AppText variant="caption" style={styles.heroBody}>
                One structured profile for location, specialization, work history, CV, and proof-backed projects.
              </AppText>
            </View>
          </View>

          <View style={styles.sectionHeading}>
            <AppText variant="h3">Professional evidence</AppText>
            <AppText variant="caption" tone="secondary">Keep every section current and recruiter-ready.</AppText>
          </View>
          <View style={styles.listCard}>
            <NavigationRow
              icon="navigate-outline"
              title="Location & specializations"
              subtitle="Choose a Jordan area, radius, and up to five career tracks"
              value={preferenceSummary}
              onPress={() => router.push('/profile/preferences')}
            />
            <NavigationRow
              icon="document-text-outline"
              title="CV & resume"
              subtitle="Upload a private PDF, DOC, or DOCX up to 10 MB"
              onPress={() => router.push('/profile/cv')}
            />
            <NavigationRow
              icon="briefcase-outline"
              title="Work experience"
              subtitle="Previous roles, internships, freelance work, and outcomes"
              onPress={() => router.push('/profile/experience')}
            />
            <NavigationRow
              icon="layers-outline"
              title="Projects & proof"
              subtitle="Repositories, live demos, summaries, and verification status"
              onPress={() => router.push('/profile/projects')}
            />
          </View>

          <View style={styles.trustNote}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.success} />
            <View style={styles.trustCopy}>
              <AppText variant="bodyStrong">Private by design</AppText>
              <AppText variant="caption" tone="secondary">
                Your CV is never public. Only you—and a company receiving your application—can access it.
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge },
  content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' },
  hero: {
    marginTop: Space.xl,
    padding: Space.xl,
    borderRadius: Radius.xl,
    backgroundColor: Colors.ink,
    flexDirection: 'row',
    gap: Space.lg,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    backgroundColor: Colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: { flex: 1, gap: 5 },
  heroEyebrow: { color: '#AFC2FF' },
  heroBody: { color: '#B8C2CF' },
  sectionHeading: { marginTop: Space.xxxl, marginBottom: Space.md, gap: 3 },
  listCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
  },
  trustNote: {
    marginTop: Space.xl,
    padding: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.successSoft,
    flexDirection: 'row',
    gap: Space.md,
  },
  trustCopy: { flex: 1, gap: 3 },
}));

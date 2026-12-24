import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { SpecializationPicker } from '@/components/SpecializationPicker';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { OptionChip, ScreenHeader } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { JORDAN_LOCATIONS, specializationBySlug } from '@/data/platform';
import {
  CareerPreferences,
  EMPTY_CAREER_PREFERENCES,
  getCareerPreferences,
  saveCareerPreferences,
} from '@/lib/careerPlatform';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const RADIUS_OPTIONS = [10, 25, 50, 100, 250] as const;

export default function CareerPreferencesScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { refreshProfile } = useAuth();
  const { language } = usePreferences();
  const [preferences, setPreferences] = useState<CareerPreferences>(EMPTY_CAREER_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    getCareerPreferences()
      .then((value) => {
        setPreferences({
          ...value,
          location_slug: value.location_slug ?? 'amman',
        });

      })
      .catch((error) =>
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Run the BMOX global platform database migration first.',
        ),
      )
      .finally(() => setIsLoading(false));
  }, []);

  const toggleSpecialization = (slug: string) => {
    setErrorMessage(null);
    setPreferences((current) => {
      const exists = current.specialization_slugs.includes(slug);
      if (!exists && current.specialization_slugs.length >= 5) {
        setErrorMessage('Choose up to five specializations.');
        return current;
      }
      const next = exists
        ? current.specialization_slugs.filter((item) => item !== slug)
        : [...current.specialization_slugs, slug];
      return {
        ...current,
        specialization_slugs: next,
        primary_specialization_slug:
          current.primary_specialization_slug === slug
            ? next[0] ?? null
            : current.primary_specialization_slug ?? next[0] ?? null,
      };
    });
  };

  const save = async () => {
    if (!preferences.location_slug) {
      setErrorMessage('Choose the location where you want to work.');
      return;
    }
    if (!preferences.specialization_slugs.length) {
      setErrorMessage('Choose at least one specialization.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      await saveCareerPreferences(preferences);
      await refreshProfile();
      router.back();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save career preferences.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader
            eyebrow="LOCATION INTELLIGENCE"
            title="Career preferences"
            onBack={() => router.back()}
          />

          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="navigate-outline" size={24} color={Colors.accentText} />
            </View>
            <View style={styles.heroCopy}>
              <AppText variant="h2">Jobs that fit your career and your life.</AppText>
              <AppText variant="body" tone="secondary">
                BMOX uses your selected location, distance, specializations, and remote preference
                to rank opportunities.
              </AppText>
            </View>
          </View>

          {isLoading ? (
            <AppText variant="body" tone="secondary" style={styles.loading}>
              Loading your preferences…
            </AppText>
          ) : (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <AppText variant="h3">Where do you want to work?</AppText>
                  <AppText variant="caption" tone="secondary">
                    Choose your home search area. Remote roles remain visible everywhere.
                  </AppText>
                </View>
                <View style={styles.locationGrid}>
                  {JORDAN_LOCATIONS.map((location) => {
                    const selected = preferences.location_slug === location.slug;
                    return (
                      <Pressable
                        key={location.slug}
                        onPress={() =>
                          setPreferences((current) => ({
                            ...current,
                            location_slug: location.slug,
                          }))
                        }
                        style={[
                          styles.locationCard,
                          selected && styles.locationCardSelected,
                        ]}>
                        <Ionicons
                          name={selected ? 'location' : 'location-outline'}
                          size={18}
                          color={selected ? Colors.white : Colors.violet}
                        />
                        <View style={styles.locationCopy}>
                          <AppText
                            variant="bodyStrong"
                            tone={selected ? 'inverse' : 'default'}>
                            {language === 'ar' ? location.nameAr : location.name}
                          </AppText>
                          <AppText
                            variant="caption"
                            tone={selected ? 'inverse' : 'tertiary'}
                            style={selected && styles.selectedMuted}>
                            {language === 'ar' ? location.name : location.nameAr}
                          </AppText>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <AppText variant="h3">Distance</AppText>
                  <AppText variant="caption" tone="secondary">
                    Show on-site and hybrid jobs within this range.
                  </AppText>
                </View>
                <View style={styles.chipRow}>
                  {RADIUS_OPTIONS.map((radius) => (
                    <OptionChip
                      key={radius}
                      label={`${radius} km`}
                      selected={preferences.radius_km === radius}
                      onPress={() =>
                        setPreferences((current) => ({ ...current, radius_km: radius }))
                      }
                    />
                  ))}
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <AppText variant="h3">Career field</AppText>
                  <AppText variant="caption" tone="secondary">
                    Pick a field, then select up to five specializations.
                  </AppText>
                </View>
                <SpecializationPicker selected={preferences.specialization_slugs} onToggle={toggleSpecialization} />
                <AppText variant="caption" tone="secondary">Choose your primary specialization from your selections.</AppText>
                <View style={styles.chipRow}>
                  {preferences.specialization_slugs.map((slug) => {
                    const item = specializationBySlug(slug);
                    return <OptionChip key={slug} label={language === 'ar' ? item?.nameAr ?? slug : item?.name ?? slug} selected={preferences.primary_specialization_slug === slug} onPress={() => setPreferences((current) => ({ ...current, primary_specialization_slug: slug }))} />;
                  })}
                </View>
              </View>

              <View style={styles.toggleCard}>
                <View style={styles.toggleCopy}>
                  <AppText variant="bodyStrong">Open to relocation</AppText>
                  <AppText variant="caption" tone="secondary">
                    Include strong roles beyond your distance range.
                  </AppText>
                </View>
                <Switch
                  value={preferences.willing_to_relocate}
                  onValueChange={(value) =>
                    setPreferences((current) => ({
                      ...current,
                      willing_to_relocate: value,
                    }))
                  }
                  trackColor={{ false: Colors.lineStrong, true: Colors.violet }}
                />
              </View>

              <View style={styles.toggleCard}>
                <View style={styles.toggleCopy}>
                  <AppText variant="bodyStrong">Instant matching alerts</AppText>
                  <AppText variant="caption" tone="secondary">
                    Notify me when a company publishes a relevant role.
                  </AppText>
                </View>
                <Switch
                  value={preferences.job_alerts_enabled}
                  onValueChange={(value) =>
                    setPreferences((current) => ({
                      ...current,
                      job_alerts_enabled: value,
                    }))
                  }
                  trackColor={{ false: Colors.lineStrong, true: Colors.violet }}
                />
              </View>

              {errorMessage ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                  <AppText variant="caption" style={styles.errorText}>
                    {errorMessage}
                  </AppText>
                </View>
              ) : null}

              <AppButton
                label={isSaving ? 'Saving preferences…' : 'Save career preferences'}
                icon="checkmark"
                onPress={save}
                disabled={isSaving}
                style={styles.saveButton}
              />
            </>
          )}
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
    alignItems: 'flex-start',
    gap: Space.lg,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: { flex: 1, gap: 5 },
  loading: { paddingVertical: Space.huge, textAlign: 'center' },
  section: { marginTop: Space.xxxl, gap: Space.md },
  sectionHeading: { gap: 4 },
  locationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  locationCard: {
    width: '48%',
    minHeight: 68,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  locationCardSelected: { backgroundColor: Colors.violet, borderColor: Colors.violet },
  locationCopy: { flex: 1 },
  selectedMuted: { opacity: 0.72 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  fieldTabs: { gap: Space.sm },
  fieldTab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  fieldTabSelected: { backgroundColor: Colors.ink, borderColor: Colors.ink },
  specializationCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  fieldTitle: {
    padding: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    backgroundColor: Colors.surfaceMuted,
  },
  fieldIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specializationList: { paddingHorizontal: Space.lg },
  specializationRow: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    gap: Space.sm,
  },
  specializationSelect: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
  },
  specializationCopy: { flex: 1 },
  primaryButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  primaryButtonActive: { backgroundColor: Colors.violet },
  toggleCard: {
    marginTop: Space.md,
    padding: Space.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  toggleCopy: { flex: 1, gap: 3 },
  errorBox: {
    marginTop: Space.lg,
    padding: Space.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
    flexDirection: 'row',
    gap: Space.sm,
  },
  errorText: { color: Colors.danger, flex: 1 },
  saveButton: { marginTop: Space.xl },
}));

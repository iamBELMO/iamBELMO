import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { normalizeSearch } from '@/lib/search';
import { OptionChip } from '@/components/PlatformUi';
import { AppButton, IconButton } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { ContentWidth, Font, Radius, Space } from '@/constants/theme';
import {
  CITY_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  EmploymentTypeValue,
  getMyCandidateSkillSlugs,
  saveCandidateOnboarding,
  SKILL_OPTIONS,
  WORK_MODE_OPTIONS,
  WorkModeValue,
} from '@/lib/candidateProfile';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STEPS = [
  {
    eyebrow: 'Professional identity',
    title: 'Start with the essentials.',
    description: 'Tell hiring teams who you are and the direction you are building toward.',
  },
  {
    eyebrow: 'Education and experience',
    title: 'Add the context behind your work.',
    description: 'Your academic path and practical experience help BMOX rank relevant roles.',
  },
  {
    eyebrow: 'Work preferences',
    title: 'Define what a good opportunity looks like.',
    description: 'Choose every option you would genuinely consider.',
  },
  {
    eyebrow: 'Skills and summary',
    title: 'Shape your professional signal.',
    description: 'Select your strongest skills and write a concise introduction.',
  },
] as const;

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function toggleValue<T extends string>(value: T, current: T[]) {
  return current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  keyboardType,
  multiline = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  helper?: string;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
  multiline?: boolean;
  maxLength?: number;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { isRtl, translate } = usePreferences();

  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <AppText variant="caption" style={styles.fieldLabel}>
          {label}
        </AppText>
        {maxLength ? (
          <AppText variant="caption" tone="tertiary">
            {value.length}/{maxLength}
          </AppText>
        ) : null}
      </View>
      <TextInput
        autoCorrect={false}
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={translate(placeholder)}
        placeholderTextColor={Colors.textTertiary}
        style={[styles.input, isRtl && styles.inputRtl, multiline && styles.inputMultiline]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
      {helper ? (
        <AppText variant="caption" tone="tertiary">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

function ChoiceChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { isRtl } = usePreferences();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceChip,
        isRtl && styles.rowRtl,
        selected && styles.choiceChipSelected,
        pressed && styles.pressed,
      ]}>
      {selected ? <Ionicons name="checkmark" size={15} color={Colors.white} /> : null}
      <AppText variant="caption" tone={selected ? 'inverse' : 'secondary'} style={styles.choiceText}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function CandidateOnboardingScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string | string[] }>();
  const isEdit = firstParam(params.mode) === 'edit';
  const { candidateProfile, profile, refreshProfile } = useAuth();
  const { isRtl, translate, language } = usePreferences();
  const scrollRef = useRef<ScrollView>(null);

  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [headline, setHeadline] = useState(profile?.headline ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [university, setUniversity] = useState(candidateProfile?.university ?? '');
  const [degree, setDegree] = useState(candidateProfile?.degree ?? '');
  const [graduationYear, setGraduationYear] = useState(
    candidateProfile?.graduation_year?.toString() ?? (new Date().getFullYear() + 1).toString(),
  );
  const [yearsExperience, setYearsExperience] = useState(
    candidateProfile?.years_experience?.toString() ?? '0',
  );
  const [workModes, setWorkModes] = useState<WorkModeValue[]>(
    candidateProfile?.preferred_work_modes ?? [],
  );
  const [employmentTypes, setEmploymentTypes] = useState<EmploymentTypeValue[]>(
    candidateProfile?.preferred_employment_types ?? [],
  );
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [skillSlugs, setSkillSlugs] = useState<string[]>([]);
  const [skillQuery, setSkillQuery] = useState('');
  const [skillCategory, setSkillCategory] = useState('');
  const [skillLimit, setSkillLimit] = useState(24);
  const [isDiscoverable, setIsDiscoverable] = useState(profile?.is_discoverable ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.full_name ?? '');
    setHeadline(profile?.headline ?? '');
    setCity(profile?.city ?? '');
    setBio(profile?.bio ?? '');
    setIsDiscoverable(profile?.is_discoverable ?? false);
  }, [profile]);

  useEffect(() => {
    if (!candidateProfile) return;
    setUniversity(candidateProfile.university ?? '');
    setDegree(candidateProfile.degree ?? '');
    setGraduationYear(
      candidateProfile.graduation_year?.toString() ?? (new Date().getFullYear() + 1).toString(),
    );
    setYearsExperience(candidateProfile.years_experience?.toString() ?? '0');
    setWorkModes(candidateProfile.preferred_work_modes ?? []);
    setEmploymentTypes(candidateProfile.preferred_employment_types ?? []);
  }, [candidateProfile]);

  useEffect(() => {
    getMyCandidateSkillSlugs().then(setSkillSlugs).catch(() => setSkillSlugs([]));
  }, []);

  const stepCopy = STEPS[step];
  const selectedSkillNames = useMemo(
    () => SKILL_OPTIONS.filter((skill) => skillSlugs.includes(skill.slug)).map((skill) => language === 'ar' ? skill.nameAr : skill.name),
    [skillSlugs, language],
  );
  const visibleSkillOptions = useMemo(() => {
    const tokens = normalizeSearch(skillQuery).split(/\s+/).filter(Boolean);
    return SKILL_OPTIONS.filter((skill) => (!skillCategory || skill.category === skillCategory)
      && tokens.every((token) => normalizeSearch(`${skill.name} ${skill.nameAr} ${skill.category} ${translate(skill.category)}`).includes(token)));
  }, [skillQuery, skillCategory, translate]);

  if (profile?.account_type === 'company') {
    return <Redirect href="/employer" />;
  }

  const validateStep = () => {
    if (step === 0) {
      if (fullName.trim().length < 2) return 'Enter your full name.';
      if (headline.trim().length < 5) return 'Add a professional headline.';
      if (city.trim().length < 2) return 'Select your city.';
    }

    if (step === 1) {
      const parsedGraduationYear = Number(graduationYear);
      const parsedExperience = Number(yearsExperience);
      if (university.trim().length < 2) return 'Add your university.';
      if (degree.trim().length < 2) return 'Add your degree or specialization.';
      if (!Number.isInteger(parsedGraduationYear) || parsedGraduationYear < 1950 || parsedGraduationYear > 2200) {
        return 'Enter a valid graduation year.';
      }
      if (!Number.isFinite(parsedExperience) || parsedExperience < 0 || parsedExperience > 60) {
        return 'Enter valid years of experience.';
      }
    }

    if (step === 2) {
      if (workModes.length === 0) return 'Select at least one work mode.';
      if (employmentTypes.length === 0) return 'Select at least one employment type.';
    }

    if (step === 3) {
      if (bio.trim().length < 40) return 'Write at least 40 characters about your professional work.';
      if (skillSlugs.length < 3) return 'Select at least three skills.';
      if (skillSlugs.length > 12) return 'Choose no more than 12 skills.';
    }

    return null;
  };

  const continueFlow = async () => {
    const validationError = validateStep();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    if (step < STEPS.length - 1) {
      setStep((current) => current + 1);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
      return;
    }

    setIsSaving(true);
    try {
      await saveCandidateOnboarding({
        fullName,
        headline,
        bio,
        city,
        university,
        degree,
        graduationYear: Number(graduationYear),
        yearsExperience: Number(yearsExperience),
        workModes,
        employmentTypes,
        skillSlugs,
        isDiscoverable,
      });
      await refreshProfile();
      router.replace(isEdit ? '/(tabs)/profile' : '/(tabs)/home');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const goBack = () => {
    setErrorMessage(null);
    if (step > 0) {
      setStep((current) => current - 1);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
      return;
    }

    if (isEdit) router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <View style={styles.header}>
          <View style={[styles.headerInner, isRtl && styles.rowRtl]}>
            {step > 0 || isEdit ? (
              <IconButton
                icon={isRtl ? 'arrow-forward' : 'arrow-back'}
                label="Go back"
                onPress={goBack}
              />
            ) : (
              <View style={styles.headerSpacer} />
            )}
            <BrandMark compact />
            <AppText variant="caption" tone="secondary">
              {step + 1} / {STEPS.length}
            </AppText>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((step + 1) / STEPS.length) * 100}%` }]} />
        </View>

        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.intro}>
              <AppText variant="eyebrow" style={styles.eyebrow}>
                {stepCopy.eyebrow}
              </AppText>
              <AppText variant="h1">{stepCopy.title}</AppText>
              <AppText variant="body" tone="secondary" style={styles.introBody}>
                {stepCopy.description}
              </AppText>
            </View>

            {step === 0 ? (
              <View style={styles.formSection}>
                <Field
                  label="Full name"
                  onChangeText={setFullName}
                  placeholder="Your full legal name"
                  value={fullName}
                />
                <Field
                  helper="Keep it specific and easy to understand."
                  label="Professional headline"
                  maxLength={180}
                  onChangeText={setHeadline}
                  placeholder="Your role, field, or professional direction"
                  value={headline}
                />
                <View style={styles.field}>
                  <AppText variant="caption" style={styles.fieldLabel}>
                    City
                  </AppText>
                  <View style={styles.choiceGrid}>
                    {CITY_OPTIONS.map((option) => (
                      <ChoiceChip
                        key={option}
                        label={option}
                        onPress={() => setCity(option)}
                        selected={city === option}
                      />
                    ))}
                  </View>
                </View>
              </View>
            ) : null}

            {step === 1 ? (
              <View style={styles.formSection}>
                <Field
                  label="University"
                  onChangeText={setUniversity}
                  placeholder="University name"
                  value={university}
                />
                <Field
                  helper="All university disciplines are welcome. Type your exact degree name, even if it is not in the career catalogue."
                  label="Degree or specialization"
                  onChangeText={setDegree}
                  placeholder="Nursing, Accounting, Arabic, Civil Engineering…"
                  value={degree}
                />
                <View style={styles.twoColumns}>
                  <View style={styles.column}>
                    <Field
                      keyboardType="number-pad"
                      label="Graduation year"
                      onChangeText={setGraduationYear}
                      placeholder="2027"
                      value={graduationYear}
                    />
                  </View>
                  <View style={styles.column}>
                    <Field
                      keyboardType="decimal-pad"
                      label="Years of experience"
                      onChangeText={setYearsExperience}
                      placeholder="0"
                      value={yearsExperience}
                    />
                  </View>
                </View>
              </View>
            ) : null}

            {step === 2 ? (
              <View style={styles.formSection}>
                <View style={styles.preferenceBlock}>
                  <AppText variant="bodyStrong">Preferred work mode</AppText>
                  <AppText variant="caption" tone="secondary">
                    Select every location setup you can work with.
                  </AppText>
                  <View style={styles.choiceGrid}>
                    {WORK_MODE_OPTIONS.map((option) => (
                      <ChoiceChip
                        key={option.value}
                        label={option.label}
                        onPress={() => setWorkModes(toggleValue(option.value, workModes))}
                        selected={workModes.includes(option.value)}
                      />
                    ))}
                  </View>
                </View>

                <View style={styles.sectionDivider} />

                <View style={styles.preferenceBlock}>
                  <AppText variant="bodyStrong">Employment type</AppText>
                  <AppText variant="caption" tone="secondary">
                    You can change these preferences at any time.
                  </AppText>
                  <View style={styles.choiceGrid}>
                    {EMPLOYMENT_TYPE_OPTIONS.map((option) => (
                      <ChoiceChip
                        key={option.value}
                        label={option.label}
                        onPress={() =>
                          setEmploymentTypes(toggleValue(option.value, employmentTypes))
                        }
                        selected={employmentTypes.includes(option.value)}
                      />
                    ))}
                  </View>
                </View>
              </View>
            ) : null}

            {step === 3 ? (
              <View style={styles.formSection}>
                <Field
                  helper="Focus on what you build, the problems you solve, and the direction you want next."
                  label="Professional summary"
                  maxLength={700}
                  multiline
                  onChangeText={setBio}
                  placeholder="My academic background, practical experience, and career goals…"
                  value={bio}
                />

                <View style={styles.field}>
                  <View style={styles.fieldLabelRow}>
                    <AppText variant="caption" style={styles.fieldLabel}>
                      Core skills
                    </AppText>
                    <AppText variant="caption" tone="tertiary">
                      {skillSlugs.length}/12 selected
                    </AppText>
                  </View>
                  {selectedSkillNames.length ? (
                    <AppText variant="caption" tone="secondary">
                      Selected: {selectedSkillNames.join(', ')}
                    </AppText>
                  ) : null}
                  <View style={styles.skillSearch}>
                    <Ionicons name="search-outline" size={17} color={Colors.textTertiary} />
                    <TextInput
                      autoCapitalize="none"
                      autoCorrect={false}
                      onChangeText={(value) => { setSkillQuery(value); setSkillLimit(24); }}
                      placeholder={translate('Search by skill or field')}
                      placeholderTextColor={Colors.textTertiary}
                      style={[styles.skillSearchInput, isRtl && styles.inputRtl]}
                      value={skillQuery}
                    />
                    {skillQuery ? (
                      <Pressable
                        accessibilityLabel="Clear skill search"
                        hitSlop={8}
                        onPress={() => setSkillQuery('')}>
                        <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
                      </Pressable>
                    ) : null}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
                    <OptionChip label="All skill areas" selected={!skillCategory} onPress={() => { setSkillCategory(''); setSkillLimit(24); }} />
                    {Array.from(new Set(SKILL_OPTIONS.map((skill) => skill.category))).map((category) => <OptionChip key={category} label={category} selected={category === skillCategory} onPress={() => { setSkillCategory(category); setSkillLimit(24); }} />)}
                  </ScrollView>
                  <View style={styles.skillGrid}>
                    {visibleSkillOptions.slice(0, skillLimit).map((skill) => (
                      <ChoiceChip
                        key={skill.slug}
                        label={language === 'ar' ? skill.nameAr : skill.name}
                        onPress={() => {
                          if (!skillSlugs.includes(skill.slug) && skillSlugs.length >= 12) {
                            setErrorMessage('Choose no more than 12 skills.');
                            return;
                          }
                          setErrorMessage(null);
                          setSkillSlugs(toggleValue(skill.slug, skillSlugs));
                        }}
                        selected={skillSlugs.includes(skill.slug)}
                      />
                    ))}
                    {visibleSkillOptions.length === 0 ? (
                      <AppText variant="caption" tone="secondary">
                        No catalogue skills match that search yet.
                      </AppText>
                    ) : null}
                  </View>
                  {visibleSkillOptions.length > skillLimit && <AppButton variant="outline" label="Show more skills" onPress={() => setSkillLimit((value) => value + 24)} />}
                </View>

                <View style={styles.visibilityCard}>
                  <View style={styles.visibilityIcon}>
                    <Ionicons name="search-outline" size={19} color={Colors.accentText} />
                  </View>
                  <View style={styles.visibilityCopy}>
                    <AppText variant="bodyStrong">Discoverable by verified companies</AppText>
                    <AppText variant="caption" tone="secondary">
                      Allow approved hiring teams to find your professional profile.
                    </AppText>
                  </View>
                  <Switch
                    onValueChange={setIsDiscoverable}
                    trackColor={{ false: Colors.lineStrong, true: '#AFC2FF' }}
                    thumbColor={isDiscoverable ? Colors.violet : Colors.white}
                    value={isDiscoverable}
                  />
                </View>
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <AppText variant="caption" style={styles.errorText}>
                  {errorMessage}
                </AppText>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={[styles.footerInner, isRtl && styles.rowRtl]}>
            <View style={[styles.footerTrust, isRtl && styles.rowRtl]}>
              <Ionicons name="shield-checkmark-outline" size={15} color={Colors.success} />
              <AppText variant="caption" tone="secondary">
                Private by default
              </AppText>
            </View>
            <AppButton
              disabled={isSaving}
              icon={step === STEPS.length - 1 ? 'checkmark' : 'arrow-forward'}
              label={
                isSaving
                  ? 'Saving profile…'
                  : step === STEPS.length - 1
                    ? isEdit
                      ? 'Save changes'
                      : 'Complete profile'
                    : 'Continue'
              }
              onPress={continueFlow}
              style={styles.continueButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Space.xl,
    paddingVertical: Space.sm,
    backgroundColor: Colors.surface,
  },
  headerInner: {
    width: '100%',
    maxWidth: ContentWidth,
    minHeight: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: 40,
  },
  progressTrack: {
    height: 3,
    backgroundColor: Colors.line,
  },
  progressFill: {
    height: 3,
    backgroundColor: Colors.violet,
  },
  scrollContent: {
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: ContentWidth,
    alignSelf: 'center',
  },
  intro: {
    paddingTop: Space.xxxl,
    gap: Space.sm,
  },
  eyebrow: {
    color: Colors.accentText,
  },
  introBody: {
    maxWidth: 560,
  },
  formSection: {
    marginTop: Space.xxxl,
    padding: Space.xl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    gap: Space.xl,
  },
  field: {
    gap: 7,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: Colors.text,
    fontWeight: '600',
  },
  input: {
    height: 52,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    color: Colors.text,
    fontFamily: Font.regular,
    fontSize: 15,
  },
  inputMultiline: {
    height: 132,
    paddingTop: Space.md,
    lineHeight: 22,
  },
  inputRtl: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  choiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  choiceChip: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  choiceChipSelected: {
    backgroundColor: Colors.violet,
    borderColor: Colors.violet,
  },
  choiceText: {
    fontWeight: '600',
  },
  twoColumns: {
    flexDirection: 'row',
    gap: Space.md,
  },
  column: {
    flex: 1,
  },
  preferenceBlock: {
    gap: Space.md,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: Colors.line,
  },
  skillGrid: {
    marginTop: Space.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  skillSearch: {
    height: 46,
    marginTop: Space.sm,
    paddingHorizontal: Space.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  skillSearchInput: {
    flex: 1,
    height: '100%',
    color: Colors.text,
    fontFamily: Font.regular,
    fontSize: 14,
  },
  visibilityCard: {
    padding: Space.lg,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  visibilityIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visibilityCopy: {
    flex: 1,
    gap: 2,
  },
  errorBox: {
    marginTop: Space.lg,
    padding: Space.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
  },
  footer: {
    paddingHorizontal: Space.xl,
    paddingTop: Space.md,
    paddingBottom: Space.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  footerInner: {
    width: '100%',
    maxWidth: ContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  footerTrust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  continueButton: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
}));

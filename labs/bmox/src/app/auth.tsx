import { Input } from '@/design/Primitives';
import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton, IconButton } from '@/components/Buttons';
import { CareerOrbit } from '@/components/Experience';
import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { AppText } from '@/components/Typography';
import { ContentWidth, Font, Radius, Shadow, Space } from '@/constants/theme';
import { errorMessage as readableError, logClientError } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import { AccountType, useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AuthMode = 'signin' | 'signup' | 'forgot';
type SignupRole = Extract<AccountType, 'candidate' | 'company'>;

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function AuthInput({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  secure = false,
  showSecure,
  onToggleSecure,
  inputMode,
  autoComplete,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secure?: boolean;
  showSecure?: boolean;
  onToggleSecure?: () => void;
  inputMode?: 'email' | 'text';
  autoComplete?: 'email' | 'name' | 'new-password' | 'current-password';
}) {
  const { translate } = usePreferences();
  return <Input label={label} leadingIcon={icon} value={value} onChangeText={onChangeText} placeholder={placeholder}
    autoCapitalize={inputMode === 'text' ? 'words' : 'none'} autoComplete={autoComplete} autoCorrect={false}
    keyboardType={inputMode === 'email' ? 'email-address' : 'default'} inputMode={inputMode}
    secureTextEntry={secure && !showSecure}
    style={secure ? { textAlign: 'left', writingDirection: 'ltr' } : undefined}
    trailing={secure && onToggleSecure ? <IconButton icon={showSecure ? 'eye-off-outline' : 'eye-outline'} label={translate(showSecure ? 'Hide password' : 'Show password')} onPress={onToggleSecure} /> : undefined} />;
}

function RoleOption({ active, icon, title, description, onPress }: {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { isRtl } = usePreferences();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={onPress}
      style={({ pressed }) => [styles.roleOption, isRtl && styles.rowRtl, active && styles.roleOptionActive, pressed && styles.pressed]}>
      <View style={[styles.roleIcon, active && styles.roleIconActive]}>
        <Ionicons name={icon} size={18} color={active ? Colors.white : Colors.textSecondary} />
      </View>
      <View style={styles.roleCopy}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="tertiary">{description}</AppText>
      </View>
      <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? Colors.violet : Colors.lineStrong} />
    </Pressable>
  );
}

export default function AuthScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string | string[]; role?: string | string[]; confirmed?: string | string[] }>();
  const requestedMode = firstParam(params.mode);
  const requestedRole = firstParam(params.role);
  const requestedConfirmation = firstParam(params.confirmed);
  const { candidateProfile, companyWorkspace, profile, session } = useAuth();
  const { isRtl } = usePreferences();

  const initialMode: AuthMode = requestedMode === 'signin' ? 'signin' : requestedMode === 'forgot' ? 'forgot' : 'signup';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [role, setRole] = useState<SignupRole>(requestedRole === 'company' ? 'company' : 'candidate');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [confirmationKind, setConfirmationKind] = useState<'signup' | 'recovery'>('signup');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!session || !profile) return;
    if (profile.account_type === 'company') {
      router.replace(companyWorkspace ? '/employer' : '/onboarding/company');
      return;
    }
    router.replace(candidateProfile?.onboarding_completed_at ? '/(tabs)/home' : '/onboarding/candidate');
  }, [candidateProfile, companyWorkspace, profile, router, session]);

  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';
  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);
  const emailRedirectTo = useMemo(
    () => Linking.createURL('/auth', { queryParams: { mode: 'signin', confirmed: 'true' } }),
    [],
  );
  const recoveryRedirectTo = useMemo(() => Linking.createURL('/reset-password'), []);

  useEffect(() => {
    if (requestedConfirmation !== 'true') return;
    setConfirmationEmail(null);
    setMode('signin');
  }, [requestedConfirmation]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setConfirmationEmail(null);
  };

  const validate = () => {
    if (isSignup && fullName.trim().length < 2) return 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return 'Enter a valid email address.';
    if (!isForgot && password.length < 8) return 'Password must contain at least 8 characters.';
    return null;
  };

  const submit = async () => {
    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      if (isForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: recoveryRedirectTo });
        if (error) throw error;
        setConfirmationKind('recovery');
        setConfirmationEmail(normalizedEmail);
        return;
      }

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo,
            data: { full_name: fullName.trim(), account_type: role },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setConfirmationKind('signup');
          setConfirmationEmail(normalizedEmail);
          setResendCooldown(45);
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (error) throw error;
    } catch (error) {
      const fallback = isForgot
        ? 'We could not send the recovery email. Try again shortly.'
        : isSignup
          ? 'We could not create your account. Check the details and try again.'
          : 'Email or password is incorrect.';
      setErrorMessage(readableError(error, fallback));
      void logClientError(error, { route: `auth.${mode}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendConfirmation = async () => {
    if (!confirmationEmail || resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setErrorMessage(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: confirmationEmail,
        options: { emailRedirectTo },
      });
      if (error) throw error;
      setResendCooldown(45);
    } catch (error) {
      setErrorMessage(readableError(error, 'Could not resend the verification email.'));
    } finally {
      setIsResending(false);
    }
  };

  if (confirmationEmail) {
    const recovery = confirmationKind === 'recovery';
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="auto" />
        <View style={styles.confirmationPage}>
          <BrandMark />
          <View style={styles.confirmationIcon}>
            <Ionicons name={recovery ? 'key-outline' : 'mail-outline'} size={30} color={Colors.accentText} />
          </View>
          <View style={styles.confirmationCopy}>
            <AppText variant="eyebrow" style={styles.eyebrow}>{recovery ? 'SECURE RECOVERY' : 'VERIFY YOUR ADDRESS'}</AppText>
            <AppText variant="h1" style={styles.centerText}>Check your inbox.</AppText>
            <AppText variant="body" tone="secondary" style={styles.centerText}>
              {recovery
                ? `If an account can receive recovery mail at ${confirmationEmail}, a secure reset link is on the way.`
                : `We sent a verification link to ${confirmationEmail}. Confirm it, then return to BMOX and sign in.`}
            </AppText>
          </View>
          {errorMessage ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}
          <View style={styles.confirmationActions}>
            {!recovery ? (
              <AppButton
                disabled={resendCooldown > 0 || isResending}
                label={isResending ? 'Sending…' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend verification email'}
                variant="outline"
                onPress={resendConfirmation}
              />
            ) : null}
            <AppButton label="Go to sign in" onPress={() => changeMode('signin')} />
            <AppButton label="Back to welcome" variant="outline" onPress={() => router.replace('/')} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardView}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={[styles.header, isRtl && styles.rowRtl]}>
              <IconButton icon={isRtl ? 'arrow-forward' : 'arrow-back'} label="Back" onPress={() => isForgot ? changeMode('signin') : router.back()} />
              <BrandMark compact />
              <LanguageToggle />
            </View>

            <View style={[styles.authLayout, wide && styles.authLayoutWide, wide && isRtl && styles.rowRtl]}>
            <View style={[styles.heading, wide && styles.headingWide]}>
              <AppText variant="eyebrow" style={styles.eyebrow}>{isForgot ? 'ACCOUNT RECOVERY' : isSignup ? 'CREATE A PROFESSIONAL IDENTITY' : 'SECURE WORKSPACE ACCESS'}</AppText>
              <AppText variant="h1">{isForgot ? 'Reset access.' : isSignup ? 'Join BMOX.' : 'Welcome back.'}</AppText>
              <AppText variant="body" tone="secondary">
                {isForgot ? 'Enter your email. We will send a secure one-time recovery link.' : isSignup ? 'Your experience, your projects, and your next opportunity. Start here.' : 'Sign in to continue to your profile, matches, and applications.'}
              </AppText>
              {wide ? <View style={{ marginTop: 24 }}><CareerOrbit compact /></View> : null}
            </View>

            <View style={[styles.formCard, wide && styles.formWide]}>
              {!isForgot ? (
                <View style={[styles.modeTabs, isRtl && styles.rowRtl]}>
                  <Pressable onPress={() => changeMode('signup')} style={[styles.modeTab, isSignup && styles.modeTabActive]}>
                    <AppText variant="button" tone={isSignup ? 'default' : 'secondary'}>Create account</AppText>
                  </Pressable>
                  <Pressable onPress={() => changeMode('signin')} style={[styles.modeTab, !isSignup && styles.modeTabActive]}>
                    <AppText variant="button" tone={!isSignup ? 'default' : 'secondary'}>Sign in</AppText>
                  </Pressable>
                </View>
              ) : null}

              {isSignup ? (
                <View style={styles.roleGroup} accessibilityRole="radiogroup">
                  <AppText variant="caption" style={styles.groupLabel}>Account type</AppText>
                  <RoleOption active={role === 'candidate'} description="Show evidence and find work" icon="person-outline" title="Candidate" onPress={() => setRole('candidate')} />
                  <RoleOption active={role === 'company'} description="Discover and hire proven talent" icon="business-outline" title="Company" onPress={() => setRole('company')} />
                </View>
              ) : null}

              <View style={styles.fields}>
                {isSignup ? <AuthInput autoComplete="name" icon="person-outline" inputMode="text" label="Full name" onChangeText={setFullName} placeholder="Your full name" value={fullName} /> : null}
                <AuthInput autoComplete="email" icon="mail-outline" inputMode="email" label="Email address" onChangeText={setEmail} placeholder="name@example.com" value={email} />
                {!isForgot ? (
                  <AuthInput autoComplete={isSignup ? 'new-password' : 'current-password'} icon="lock-closed-outline" label="Password" onChangeText={setPassword} onToggleSecure={() => setShowPassword((current) => !current)} placeholder={isSignup ? 'At least 8 characters' : 'Your password'} secure showSecure={showPassword} value={password} />
                ) : null}
              </View>

              {!isSignup && !isForgot ? (
                <Pressable hitSlop={8} onPress={() => changeMode('forgot')} style={({ pressed }) => [styles.securityNote, pressed && styles.pressed]}>
                  <Ionicons name="key-outline" size={16} color={Colors.accentText} />
                  <AppText variant="caption" style={styles.eyebrow}>Forgot password?</AppText>
                </Pressable>
              ) : null}

              {errorMessage ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}

              <AppButton
                disabled={isSubmitting}
                icon={isForgot ? 'mail-outline' : isSignup ? 'arrow-forward' : 'log-in-outline'}
                label={isSubmitting ? 'Please wait…' : isForgot ? 'Send secure reset link' : isSignup ? 'Create account' : 'Sign in'}
                onPress={submit}
              />

              <View style={styles.securityNote}>
                <Ionicons name="shield-checkmark-outline" size={16} color={Colors.success} />
                <AppText variant="caption" tone="secondary" style={styles.securityCopy}>{isRtl ? 'ملفك المهني، بمساحة تختار كيف تشاركها.' : 'Your professional profile. Shared on your terms.'}</AppText>
              </View>
            </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  authLayout: { gap: 24 }, authLayoutWide: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 32, gap: 36 }, headingWide: { flex: 1, paddingTop: 12 }, formWide: { flex: 1.2 },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: ContentWidth,
    alignSelf: 'center',
  },
  header: {
    minHeight: 84,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: 40,
  },
  heading: {
    marginTop: 28,
    gap: Space.sm,
  },
  eyebrow: {
    color: Colors.accentText,
  },
  formCard: {
    marginTop: 0,
    padding: Space.xl,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
    gap: Space.xl,
    ...Shadow,
  },
  modeTabs: {
    padding: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceMuted,
    flexDirection: 'row',
  },
  modeTab: {
    flex: 1,
    minHeight: 48,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabActive: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  roleGroup: {
    gap: Space.sm,
  },
  groupLabel: {
    color: Colors.text,
    fontWeight: '600',
    marginBottom: 2,
  },
  roleOption: {
    minHeight: 68,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  roleOptionActive: {
    borderColor: Colors.violet,
    backgroundColor: Colors.blueSoft,
  },
  roleIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  roleIconActive: {
    backgroundColor: Colors.violet,
  },
  roleCopy: {
    flex: 1,
    gap: 2,
  },
  fields: {
    gap: Space.lg,
  },
  field: {
    gap: 7,
  },
  fieldLabel: {
    color: Colors.text,
    fontWeight: '600',
  },
  inputWrap: {
    minHeight: 52,
    paddingHorizontal: Space.md,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  input: {
    flex: 1,
    height: 50,
    color: Colors.text,
    fontFamily: Font.regular,
    fontSize: 15,
  },
  inputRtl: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  errorBox: {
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
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  securityCopy: {
    flexShrink: 1,
  },
  confirmationPage: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.xxxl,
    alignItems: 'center',
  },
  confirmationIcon: {
    width: 64,
    height: 64,
    marginTop: 90,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  confirmationCopy: {
    marginTop: Space.xl,
    alignItems: 'center',
    gap: Space.sm,
  },
  centerText: {
    textAlign: 'center',
  },
  confirmationActions: {
    width: '100%',
    marginTop: Space.xxxl,
    gap: Space.md,
  },
  pressed: {
    opacity: 0.76,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
}));

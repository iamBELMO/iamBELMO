import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { errorMessage, logClientError } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ResetPasswordScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const submit = async () => {
    if (working) return;
    if (!session) {
      setError('This recovery link is no longer valid. Request a new password reset email.');
      return;
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      const { error: revokeError } = await supabase.auth.signOut({ scope: 'others' });
      if (revokeError) console.warn('Unable to revoke other BMOX sessions:', revokeError.message);
      setSuccess(true);
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to update your password. Request a new recovery email and try again.'));
      void logClientError(caught, { route: 'reset-password.update' });
    } finally {
      setWorking(false);
    }
  };

  if (success) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <View style={styles.successIcon}><Ionicons name="checkmark" size={32} color={Colors.white} /></View>
          <AppText variant="h1" style={styles.centerText}>Password updated.</AppText>
          <AppText variant="body" tone="secondary" style={styles.centerText}>Your new password is active. Other BMOX sessions were revoked when supported by the current session.</AppText>
          <AppButton label="Continue to BMOX" icon={directionRtl ? 'arrow-back' : 'arrow-forward'} onPress={() => router.replace('/')} style={styles.fullButton} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <View style={styles.content}>
          <BrandMark />
          <View style={styles.heading}>
            <AppText variant="eyebrow" style={styles.eyebrow}>SECURE ACCOUNT RECOVERY</AppText>
            <AppText variant="h1">Create a new password.</AppText>
            <AppText variant="body" tone="secondary">Use a strong password you do not reuse on other services.</AppText>
          </View>

          {!session ? (
            <View style={styles.warningBox}>
              <Ionicons name="warning-outline" size={20} color={Colors.warning} />
              <AppText variant="caption" style={styles.warningText}>The secure recovery session is missing or expired. Go back and request a fresh recovery email.</AppText>
            </View>
          ) : null}

          <View style={styles.field}>
            <AppText variant="caption" tone="secondary">New password</AppText>
            <View style={styles.inputRow}>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry={secure} autoCapitalize="none" autoComplete="new-password" placeholder="At least 8 characters" placeholderTextColor={Colors.textTertiary} style={styles.input} />
              <Pressable accessibilityLabel={secure ? 'Show password' : 'Hide password'} onPress={() => setSecure((value) => !value)} style={styles.eyeButton}>
                <Ionicons name={secure ? 'eye-outline' : 'eye-off-outline'} size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <AppText variant="caption" tone="secondary">Confirm password</AppText>
            <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={secure} autoCapitalize="none" autoComplete="new-password" placeholder="Repeat your password" placeholderTextColor={Colors.textTertiary} style={styles.inputStandalone} />
          </View>

          {error ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={19} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{error}</AppText></View> : null}

          <AppButton label={working ? 'Updating password…' : 'Update password'} disabled={working || !session} icon="shield-checkmark-outline" onPress={() => void submit()} />
          <Pressable onPress={() => router.replace('/auth')} style={styles.backLink}><AppText variant="caption" tone="accent">Back to sign in</AppText></Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  safeArea: { flex: 1, backgroundColor: Colors.canvas },
  keyboard: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: ContentWidth, alignSelf: 'center', padding: Space.xl, gap: Space.xl, justifyContent: 'center' },
  heading: { gap: Space.sm },
  eyebrow: { color: Colors.accentText },
  field: { gap: Space.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.md, backgroundColor: Colors.surface },
  input: { flex: 1, minHeight: 54, paddingHorizontal: Space.lg, fontSize: 15, color: Colors.text },
  inputStandalone: { minHeight: 54, paddingHorizontal: Space.lg, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.md, backgroundColor: Colors.surface, fontSize: 15, color: Colors.text },
  eyeButton: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  errorBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft },
  errorText: { flex: 1, color: Colors.danger },
  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.warningSoft },
  warningText: { flex: 1, color: Colors.warning },
  backLink: { alignSelf: 'center', padding: Space.sm },
  centered: { flex: 1, width: '100%', maxWidth: ContentWidth, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: Space.lg, padding: Space.xl },
  successIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.success },
  centerText: { textAlign: 'center' },
  fullButton: { alignSelf: 'stretch' },
}));

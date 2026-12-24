import { CollectionProvider } from '@/providers/CollectionProvider';
import { LtrLayout } from '@/constants/theme';
import { useQuietMotion } from '@/design/Motion';
import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { DesignFonts } from '@/design/Fonts';
import { ToastProvider } from '@/design/Overlays';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import '@/global.css';
import { BrandIntro } from '@/components/BrandIntro';

import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { SavedJobsProvider } from '@/providers/SavedJobsProvider';
import { errorMessage } from '@/lib/production';
import { PreferencesProvider } from '@/providers/PreferencesProvider';
import { ProductionErrorBoundary } from '@/components/ProductionErrorBoundary';
import '@/lib/installStorage';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { useCallback, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

function AppNavigator() {
  const styles = useStyles();
  const { colors: Colors, dark } = useDesignTheme();
  const quiet = useQuietMotion();

  const { candidateProfile, isLoading, isProfileLoading, profile, profileError, refreshProfile, signOut, session } = useAuth();
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  if (session && !profile && profileError && !isProfileLoading) {
    return <View style={styles.recoveryScreen}>
      <BrandMark />
      <AppText variant="h2">Let’s reconnect.</AppText>
      <AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 420 }}>{profileError}</AppText>
      <AppButton label="Try again" icon="refresh" onPress={() => void refreshProfile()} />
      <AppButton label="Sign in again" variant="ghost" onPress={() => { setRecoveryError(null); void signOut().catch((caught) => setRecoveryError(errorMessage(caught))); }} />
      {recoveryError ? <AppText variant="caption" style={{ color: Colors.danger }}>{recoveryError}</AppText> : null}
    </View>;
  }

  if (isLoading || (session && !profile)) {
    return (
      <View style={styles.loadingScreen}>
        <BrandMark inverse />
        <ActivityIndicator color={Colors.accentText} size="small" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        initialRouteName="index"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.canvas },
          animation: quiet ? 'none' : 'fade',
          animationDuration: 200,
        }}>
        {/* Keep the signed-out fallback before public deep-link destinations. */}
        <Stack.Screen name="index" options={{ animation: quiet ? 'none' : 'fade' }} />
        <Stack.Screen name="auth" options={{ animation: quiet ? 'none' : 'fade_from_bottom' }} />
        <Stack.Screen name="reset-password" options={{ animation: quiet ? 'none' : 'fade_from_bottom' }} />
        <Stack.Screen name="portfolio" />
        <Stack.Screen name="founder-services" />
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen name="admin" />
          <Stack.Screen name="control-center" />
          <Stack.Screen name="account-review" />
          <Stack.Screen name="onboarding/candidate" options={{ animation: quiet ? 'none' : 'slide_from_bottom' }} />
          <Stack.Screen name="onboarding/company" options={{ animation: quiet ? 'none' : 'slide_from_bottom' }} />
          <Stack.Protected
            guard={
              profile?.account_type !== 'candidate' ||
              Boolean(candidateProfile?.onboarding_completed_at)
            }>
            <Stack.Screen name="(tabs)" options={{ animation: quiet ? 'none' : 'fade' }} />
            <Stack.Screen name="job/[id]" />
            <Stack.Screen name="employer" />
            <Stack.Screen name="employer/jobs/new" options={{ animation: quiet ? 'none' : 'slide_from_bottom' }} />
            <Stack.Screen name="profile/career" />
            <Stack.Screen name="profile/cv" />
            <Stack.Screen name="profile/experience" />
            <Stack.Screen name="profile/projects" />
            <Stack.Screen name="profile/preferences" />
            <Stack.Screen name="messages/[id]" />
            <Stack.Screen name="network" />
            <Stack.Screen name="assistant" options={{ animation: quiet ? 'none' : 'slide_from_bottom' }} />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="career-workspace" />
            <Stack.Screen name="preparation" />
            <Stack.Screen name="challenges" />
            <Stack.Screen name="calendar" />
            <Stack.Screen name="market/project" />
            <Stack.Screen name="market/edit" />
            <Stack.Screen name="market/studio" />
            <Stack.Screen name="market/requests" />
            <Stack.Screen name="market/order" />
            <Stack.Screen name="market/admin" />
            <Stack.Screen name="applications" />
            <Stack.Screen name="company" />
            <Stack.Screen name="saved-searches" />
          </Stack.Protected>
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // Once per app opening; navigation never replays the intro. Keep auth mounted below it.
  const [showIntro, setShowIntro] = useState(true);
  const finishIntro = useCallback(() => setShowIntro(false), []);

  return (
    <GestureHandlerRootView style={[{ flex: 1 }, LtrLayout]}>
      <PreferencesProvider>
        <DesignFonts><ToastProvider><AuthProvider>
          <SavedJobsProvider><CollectionProvider>
          <ProductionErrorBoundary>
            <AppNavigator />
          </ProductionErrorBoundary>
          </CollectionProvider></SavedJobsProvider>
        </AuthProvider>
        {showIntro ? <BrandIntro onFinish={finishIntro} /> : null}
      </ToastProvider></DesignFonts></PreferencesProvider>
    </GestureHandlerRootView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    backgroundColor: Colors.ink,
  },
  recoveryScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 28, backgroundColor: Colors.canvas },
}));

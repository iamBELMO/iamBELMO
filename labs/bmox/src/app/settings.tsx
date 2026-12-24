import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { BMOX_RELEASE } from '@/constants/brand';
import { SiteContent } from '@/components/SiteContent';
import { AdminEntry } from '@/components/AdminEntry';
import { ConnectionMetrics } from '@/components/ConnectionMetrics';
import { ServiceCheck } from '@/components/ServiceCheck';
import { PageHeading } from '@/components/Experience';
import { Alert } from '@/lib/alert';
import { NavigationRow, ScreenHeader } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius, Space, type ThemeMode } from '@/constants/theme';
import {
  errorMessage,
  getMyDataExport,
  getPrivacySettings,
  requestAccountDeletion,
  type PrivacySettings,
  updatePrivacySettings,
} from '@/lib/production';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, Switch, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function SelectionRow({ icon, label, selected, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { isRtl } = usePreferences();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [styles.selectionRow, isRtl && styles.rowRtl, pressed && styles.pressed]}>
      <View style={[styles.selectionIcon, selected && styles.selectionIconActive]}><Ionicons name={icon} size={19} color={selected ? Colors.white : Colors.textSecondary} /></View>
      <AppText variant="bodyStrong" style={styles.selectionLabel}>{label}</AppText>
      <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={selected ? Colors.violet : Colors.lineStrong} />
    </Pressable>
  );
}

function PrivacyRow({ icon, title, subtitle, value, disabled, onValueChange }: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return <View style={styles.privacyRow}>
    <View style={styles.selectionIcon}><Ionicons name={icon} size={19} color={Colors.textSecondary} /></View>
    <View style={styles.privacyCopy}><AppText variant="bodyStrong">{title}</AppText><AppText variant="caption" tone="secondary">{subtitle}</AppText></View>
    <Switch value={value} disabled={disabled} onValueChange={onValueChange} trackColor={{ true: Colors.violetSoft }} />
  </View>;
}

const DEFAULT_PRIVACY: Omit<PrivacySettings, 'user_id' | 'updated_at'> = {
  show_city: true,
  show_avatar: true,
  allow_direct_messages: true,
};

export default function SettingsScreen() {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  const router = useRouter();
  const { companyWorkspace, profile, user, signOut, signOutEverywhere } = useAuth();
  const { language, setLanguage, setThemeMode, t, themeMode } = usePreferences();
  const [privacy, setPrivacy] = useState(DEFAULT_PRIVACY);
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true; setPrivacyLoading(true); setPrivacy(DEFAULT_PRIVACY);
    getPrivacySettings()
      .then((value) => { if (active && value) setPrivacy({ show_city: value.show_city, show_avatar: value.show_avatar, allow_direct_messages: value.allow_direct_messages }); })
      .catch((caught) => { if (active) setError(errorMessage(caught)); })
      .finally(() => { if (active) setPrivacyLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  const themeOptions: { value: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { value: 'system', label: t('system'), icon: 'phone-portrait-outline' },
    { value: 'light', label: t('light'), icon: 'sunny-outline' },
    { value: 'dark', label: t('dark'), icon: 'moon-outline' },
  ];

  const changePrivacy = async (key: keyof typeof DEFAULT_PRIVACY, value: boolean) => {
    if (!user?.id || working) return;
    setWorking('privacy');
    const previous = privacy[key];
    setPrivacy((current) => ({ ...current, [key]: value }));
    setError(null);
    try { await updatePrivacySettings(user.id, { [key]: value }); }
    catch (caught) {
      setPrivacy((current) => ({ ...current, [key]: previous }));
      setError(errorMessage(caught, 'Unable to update privacy settings.'));
    } finally { setWorking(null); }
  };

  const exportData = async () => {
    setWorking('export'); setError(null); setNotice(null);
    try {
      const data = await getMyDataExport();
      await Share.share({ title: 'BMOX personal data export', message: JSON.stringify(data, null, 2) });
      setNotice('Your personal BMOX data export is ready in the share sheet.');
    } catch (caught) { setError(errorMessage(caught, 'Unable to create your data export.')); }
    finally { setWorking(null); }
  };

  const deletionRequest = () => Alert.alert(
    'Request account deletion?',
    'This creates a formal deletion request for your BMOX account and associated profile data. You can cancel the request before processing begins.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Request deletion', style: 'destructive', onPress: async () => {
        setWorking('delete'); setError(null); setNotice(null);
        try { await requestAccountDeletion(); setNotice('Account deletion request submitted.'); }
        catch (caught) { setError(errorMessage(caught, 'Unable to submit deletion request.')); }
        finally { setWorking(null); }
      } },
    ],
  );

  const globalSignOut = () => Alert.alert(
    'Sign out everywhere?',
    'This revokes BMOX sessions across your devices.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out everywhere', style: 'destructive', onPress: () => { void signOutEverywhere().catch((caught) => setError(errorMessage(caught))); } }],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenHeader eyebrow="BMOX CONTROL CENTER" title={t('settings')} onBack={() => router.back()} />

          <PageHeading label="DESIGNED AROUND YOU" title="Your space. Your settings." description="Keep the details right, so you can focus on what comes next." />

          <View style={styles.identityCard}>
            <View style={styles.identityIcon}><Ionicons name="shield-checkmark-outline" size={21} color={Colors.accentText} /></View>
            <View style={styles.identityCopy}><AppText variant="bodyStrong">Your account</AppText><AppText variant="caption" tone="secondary">{user?.email ?? 'No email available'}</AppText><AppText variant="caption" tone="tertiary">Keep your email up to date so you can recover access.</AppText></View>
          </View>



          {notice ? <View style={styles.notice}><Ionicons name="checkmark-circle-outline" size={18} color={Colors.success} /><AppText variant="caption" style={styles.noticeText}>{notice}</AppText></View> : null}
          {error ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{error}</AppText></View> : null}

          <View style={[styles.sectionGrid, wide && styles.sectionGridWide]}>
          <View style={[styles.section, wide && styles.sectionWide]}>
            <View style={styles.sectionHeading}><AppText variant="h3">Account & career</AppText><AppText variant="caption" tone="secondary">Control professional identity, documents, and automated opportunity discovery.</AppText></View>
            <View style={styles.card}>
              {profile?.account_type === 'candidate' ? <>
                <NavigationRow icon="person-circle-outline" title="Profile photo & identity" subtitle="Edit your public professional profile." onPress={() => router.push('/(tabs)/profile')} /><View style={styles.divider} />
                <NavigationRow icon="options-outline" title="Career preferences" subtitle="Location, specializations, work modes, and alerts." onPress={() => router.push('/profile/preferences')} /><View style={styles.divider} />
                <NavigationRow icon="notifications-outline" title="Saved search alerts" subtitle="Pause or delete automated opportunity watchers." onPress={() => router.push('/saved-searches')} /><View style={styles.divider} />
                <NavigationRow icon="document-text-outline" title="CV & documents" subtitle="Manage the résumé shared with hiring teams." onPress={() => router.push('/profile/cv')} /><View style={styles.divider} />
              </> : <><NavigationRow icon="business-outline" title="Company workspace" subtitle="Manage roles, applicants, and your hiring team." value={companyWorkspace?.name} onPress={() => router.push('/employer')} /><View style={styles.divider} /></>}
              <NavigationRow icon="notifications-outline" title="Notification center" subtitle="Review job, message, and application updates." onPress={() => router.push('/notifications')} />
            </View>
          </View>

          <View style={[styles.section, wide && styles.sectionWide]}>
            <View style={styles.sectionHeading}><AppText variant="h3">Privacy</AppText><AppText variant="caption" tone="secondary">Choose what is visible and whether professionals can start direct conversations.</AppText></View>
            <View style={styles.card}>
              <PrivacyRow icon="location-outline" title="Show city" subtitle="Allow your city to appear on discoverable profile surfaces." value={privacy.show_city} disabled={privacyLoading || working === 'privacy'} onValueChange={(value) => void changePrivacy('show_city', value)} /><View style={styles.divider} />
              <PrivacyRow icon="image-outline" title="Show profile photo" subtitle="Allow your professional avatar on public profile surfaces." value={privacy.show_avatar} disabled={privacyLoading || working === 'privacy'} onValueChange={(value) => void changePrivacy('show_avatar', value)} /><View style={styles.divider} />
              <PrivacyRow icon="chatbubbles-outline" title="Allow direct messages" subtitle="When off, new networking conversations cannot be started with you." value={privacy.allow_direct_messages} disabled={privacyLoading || working === 'privacy'} onValueChange={(value) => void changePrivacy('allow_direct_messages', value)} />
            </View>
          </View>

          <View style={[styles.section, wide && styles.sectionWide]}>
            <View style={styles.sectionHeading}><AppText variant="h3">Security & personal data</AppText><AppText variant="caption" tone="secondary">Session revocation, portable data export, and account deletion controls.</AppText></View>
            <View style={styles.card}>
              <NavigationRow icon="download-outline" title="Export my BMOX data" subtitle="Generate a user-controlled JSON copy of profile and platform data." onPress={() => void exportData()} /><View style={styles.divider} />
              <NavigationRow icon="log-out-outline" title="Sign out this device" subtitle="End only the local BMOX session." onPress={() => { void signOut().catch((caught) => setError(errorMessage(caught))); }} /><View style={styles.divider} />
              <NavigationRow icon="shield-outline" title="Sign out everywhere" subtitle="Revoke active BMOX sessions across devices." onPress={globalSignOut} /><View style={styles.divider} />
              <NavigationRow icon="trash-outline" title="Request account deletion" subtitle="Submit a formal deletion request for your account data." onPress={deletionRequest} />
            </View>
            {working ? <AppText variant="caption" tone="tertiary">Processing {working}…</AppText> : null}
          </View>

          <View style={[styles.section, wide && styles.sectionWide]}>
            <View style={styles.sectionHeading}><AppText variant="h3">{t('appearance')}</AppText><AppText variant="caption" tone="secondary">Choose how BMOX looks across the app.</AppText></View>
            <View style={styles.card}>{themeOptions.map((option, index) => <View key={option.value}><SelectionRow icon={option.icon} label={option.label} selected={themeMode === option.value} onPress={() => setThemeMode(option.value)} />{index < themeOptions.length - 1 ? <View style={styles.divider} /> : null}</View>)}</View>
          </View>

          <View style={[styles.section, wide && styles.sectionWide]}>
            <View style={styles.sectionHeading}><AppText variant="h3">{t('language')}</AppText><AppText variant="caption" tone="secondary">Job content and navigation can switch between English and Arabic.</AppText></View>
            <View style={styles.card}><SelectionRow icon="language-outline" label={t('english')} selected={language === 'en'} onPress={() => setLanguage('en')} /><View style={styles.divider} /><SelectionRow icon="language-outline" label={t('arabic')} selected={language === 'ar'} onPress={() => setLanguage('ar')} /></View>
          </View>

          </View>
          <AdminEntry />
          <NavigationRow icon="storefront-outline" title={language === 'ar' ? 'استوديو المشاريع' : 'Project studio'} subtitle={language === 'ar' ? 'إعلاناتك ومشاركات الفريق' : 'Your listings and team contributions'} onPress={() => router.push('/market/studio')} />
          <NavigationRow icon="receipt-outline" title={language === 'ar' ? 'طلبات المشاريع' : 'Project requests'} subtitle={language === 'ar' ? 'العروض والتسليم والمحادثات' : 'Offers, deliveries and conversations'} onPress={() => router.push('/market/requests')} />
          <NavigationRow icon="calendar-outline" title={language === 'ar' ? 'تقويم المقابلات' : 'Interview calendar'} subtitle={language === 'ar' ? 'التفرغ والمواعيد والاقتراحات' : 'Availability, appointments and proposals'} onPress={() => router.push('/calendar')} />
          <NavigationRow icon="shield-outline" title={language === 'ar' ? 'مراجعة الحساب' : 'Account review'} subtitle={language === 'ar' ? 'حالة النشاط والاعتراضات' : 'Activity restrictions and appeals'} onPress={() => router.push('/account-review')} />
          <SiteContent section="faq" />
          <SiteContent section="services" />
          <AppText selectable variant="caption" tone="secondary">{language === 'ar' ? 'الحساب الحالي: ' : 'Signed in as: '}{user?.email}</AppText>
          <NavigationRow icon="sparkles-outline" title="Career workspace" subtitle="Portfolio, applications, resume and delivery preferences." onPress={()=>router.push('/career-workspace')} />
          <NavigationRow icon="paper-plane-outline" title={language === 'ar' ? 'خدمات مؤسس BMOX' : 'Services from the BMOX founder'} subtitle="BELMO LABS · @iamBELMO" onPress={() => router.push('/founder-services')} />
          <ServiceCheck />
          <ConnectionMetrics />
          <View style={styles.trustCard}><View style={styles.trustIcon}><Ionicons name="shield-checkmark-outline" size={22} color={Colors.success} /></View><View style={styles.trustCopy}><AppText variant="bodyStrong">Responsible matching</AppText><AppText variant="caption" tone="secondary">Opportunity suggestions use your chosen field and location. You choose which roles to pursue.</AppText></View></View>

          <AppText variant="caption" tone="tertiary" style={styles.version}>BMOX {BMOX_RELEASE} · Made for your next</AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(Colors => ({
  sectionGrid: { gap: 24, marginTop: 28 }, sectionGridWide: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }, sectionWide: { width: '48.5%', flexGrow: 1 },
  safeArea: { flex: 1, backgroundColor: Colors.canvas }, scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, intro: { marginTop: Space.xl, gap: Space.sm },
  identityCard: { marginTop: 0, padding: 24, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, flexDirection: 'row', gap: Space.md, alignItems: 'flex-start' }, identityIcon: { width: 42, height: 42, borderRadius: Radius.md, backgroundColor: Colors.violetSoft, alignItems: 'center', justifyContent: 'center' }, identityCopy: { flex: 1, gap: 3 },
  jordanCard: { marginTop: Space.xl, padding: Space.xl, borderRadius: Radius.xl, backgroundColor: Colors.ink, flexDirection: 'row', alignItems: 'center', gap: Space.lg, overflow: 'hidden' }, jordanFlag: { width: 60, height: 40, borderRadius: 8, overflow: 'hidden', backgroundColor: Colors.white }, jordanBlack: { flex: 1, backgroundColor: '#101820' }, jordanWhite: { flex: 1, backgroundColor: '#FFFFFF' }, jordanGreen: { flex: 1, backgroundColor: '#007A3D' }, jordanRed: { position: 'absolute', left: -17, top: -5, width: 43, height: 43, backgroundColor: '#CE1126', transform: [{ rotateZ: '45deg' }] }, jordanStar: { position: 'absolute', left: 8, top: 10, color: '#FFFFFF', fontSize: 11 }, jordanCopy: { flex: 1, gap: 3 }, jordanEyebrow: { color: '#57D6A3' }, jordanMuted: { color: '#B6C1CF' },
  notice: { marginTop: Space.lg, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.successSoft, flexDirection: 'row', gap: Space.sm }, noticeText: { color: Colors.success, flex: 1 }, error: { marginTop: Space.lg, padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm }, errorText: { color: Colors.danger, flex: 1 },
  section: { gap: Space.md }, sectionHeading: { gap: 6, paddingHorizontal: 4 }, card: { borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line, overflow: 'hidden', backgroundColor: Colors.surface },
  selectionRow: { minHeight: 64, paddingHorizontal: Space.lg, flexDirection: 'row', alignItems: 'center', gap: Space.md }, selectionIcon: { width: 38, height: 38, borderRadius: Radius.sm, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }, selectionIconActive: { backgroundColor: Colors.violet }, selectionLabel: { flex: 1 },
  privacyRow: { minHeight: 76, paddingHorizontal: Space.lg, paddingVertical: Space.sm, flexDirection: 'row', alignItems: 'center', gap: Space.md }, privacyCopy: { flex: 1, gap: 3 }, divider: { height: 1, backgroundColor: Colors.line, marginLeft: 68 },
  trustCard: { marginTop: Space.xxxl, padding: Space.lg, borderRadius: Radius.lg, backgroundColor: Colors.successSoft, flexDirection: 'row', gap: Space.md }, trustIcon: { width: 42, height: 42, borderRadius: Radius.md, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' }, trustCopy: { flex: 1, gap: 3 },
  version: { marginTop: Space.xxxl, textAlign: 'center' }, pressed: { opacity: 0.7 }, rowRtl: { flexDirection: 'row-reverse' },
}));

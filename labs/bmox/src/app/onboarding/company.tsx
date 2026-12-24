import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { OptionChip, PlatformField } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { CAREER_FIELDS, JORDAN_LOCATIONS } from '@/data/platform';
import { createCompanyWorkspace } from '@/lib/companyPlatform';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SIZES = ['1–10', '11–50', '51–200', '201–500', '501+'];

export default function CompanyOnboardingScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { profile, refreshProfile } = useAuth(); const { language } = usePreferences();
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [website, setWebsite] = useState(''); const [locationSlug, setLocationSlug] = useState('amman'); const [fieldSlug, setFieldSlug] = useState(''); const [size, setSize] = useState('1–10'); const [isSaving, setIsSaving] = useState(false); const [errorMessage, setErrorMessage] = useState<string | null>(null);
  if (profile?.account_type !== 'company') return <SafeAreaView style={styles.safeArea}><View style={styles.center}><AppText variant="h2">Company access required</AppText><AppButton label="Back" onPress={() => router.replace('/')} /></View></SafeAreaView>;
  const save = async () => { if (name.trim().length < 2 || description.trim().length < 20) { setErrorMessage('Add a company name and a clear description of at least 20 characters.'); return; } if (!fieldSlug) { setErrorMessage('Choose your organization’s field.'); return; } setIsSaving(true); setErrorMessage(null); try { await createCompanyWorkspace({ name, description, websiteUrl: website, citySlug: locationSlug, industryFieldSlug: fieldSlug, employeeCountRange: size }); await refreshProfile(); router.replace('/employer'); } catch (error) { setErrorMessage(error instanceof Error ? error.message : 'Unable to create company workspace.'); } finally { setIsSaving(false); } };
  return <SafeAreaView style={styles.safeArea} edges={['top']}><ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><View style={styles.content}><BrandMark /><View style={styles.heading}><AppText variant="eyebrow" style={styles.eyebrow}>COMPANY VERIFICATION STARTS HERE</AppText><AppText variant="h1">Create your hiring workspace.</AppText><AppText variant="body" tone="secondary">Build a credible company presence, publish proof-first roles, and connect with relevant talent.</AppText></View><View style={styles.formCard}><PlatformField label="Company name" value={name} onChangeText={setName} placeholder="Legal or trading name" /><PlatformField label="Company website" value={website} onChangeText={setWebsite} placeholder="https://company.com" keyboardType="url" autoCapitalize="none" /><PlatformField label="About the company" value={description} onChangeText={setDescription} placeholder="Your services, the people you serve, and your team." multiline />
    <View style={styles.group}><AppText variant="caption" tone="secondary">Headquarters in Jordan</AppText><View style={styles.chips}>{JORDAN_LOCATIONS.map((location) => <OptionChip key={location.slug} label={language === 'ar' ? location.nameAr : location.name} selected={locationSlug === location.slug} onPress={() => setLocationSlug(location.slug)} />)}</View></View>
    <View style={styles.group}><AppText variant="caption" tone="secondary">Industry</AppText><View style={styles.chips}>{CAREER_FIELDS.map((field) => <OptionChip key={field.slug} label={language === 'ar' ? field.nameAr : field.name} selected={fieldSlug === field.slug} onPress={() => setFieldSlug(field.slug)} />)}</View></View>
    <View style={styles.group}><AppText variant="caption" tone="secondary">Team size</AppText><View style={styles.chips}>{SIZES.map((item) => <OptionChip key={item} label={item} selected={size === item} onPress={() => setSize(item)} />)}</View></View>
    {errorMessage ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={18} color={Colors.danger} /><AppText variant="caption" style={styles.errorText}>{errorMessage}</AppText></View> : null}<AppButton label={isSaving ? 'Creating workspace…' : 'Create company workspace'} icon={directionRtl ? 'arrow-back' : 'arrow-forward'} disabled={isSaving} onPress={save} /><View style={styles.trust}><Ionicons name="shield-checkmark-outline" size={18} color={Colors.success} /><AppText variant="caption" tone="secondary" style={styles.trustCopy}>Publishing and candidate access are protected by company membership and row-level permissions.</AppText></View></View></View></ScrollView></SafeAreaView>;
}

const useStyles = createThemedStyles(Colors => ({ safeArea: { flex: 1, backgroundColor: Colors.canvas }, scrollContent: { paddingHorizontal: Space.xl, paddingVertical: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.lg, padding: Space.xl }, heading: { marginTop: Space.xxxl, gap: Space.sm }, eyebrow: { color: Colors.accentText }, formCard: { marginTop: Space.xxl, padding: Space.xl, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface, gap: Space.xl }, group: { gap: Space.sm }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }, error: { padding: Space.md, borderRadius: Radius.md, backgroundColor: Colors.dangerSoft, flexDirection: 'row', gap: Space.sm }, errorText: { color: Colors.danger, flex: 1 }, trust: { flexDirection: 'row', gap: Space.sm }, trustCopy: { flex: 1 } }));

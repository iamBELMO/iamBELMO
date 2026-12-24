import { NavigationRow } from '@/components/PlatformUi';
import { usePlatformRole } from '@/hooks/usePlatformRole';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useRouter } from 'expo-router';

export function AdminEntry() {
  const { role } = usePlatformRole();
  const { language } = usePreferences();
  const router = useRouter();
  if (!role) return null;
  const ar = language === 'ar';
  return <NavigationRow icon="shield-checkmark-outline"
    title={ar ? 'لوحة إدارة BMOX' : 'BMOX admin console'}
    subtitle={role === 'platform_owner' ? (ar ? 'مالك المنصة · المستخدمون والشركات والبلاغات' : 'Platform owner · people, companies and moderation')
      : (ar ? 'إدارة الشركات والفرص والبلاغات' : 'Companies, opportunities and reports')}
    onPress={() => router.push('/admin')} />;
}

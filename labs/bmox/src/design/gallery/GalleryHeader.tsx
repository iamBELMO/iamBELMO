import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/Typography';
import { IconButton } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useDesignTheme } from '@/design/useDesignTheme';
import { BottomSheet } from '@/design/Overlays';
import { ListRow } from '@/design/Primitives';
import { Entrance, PressFeedback } from '@/design/Motion';
export function GalleryHeader({ title, collapsed = false }: { title?: string; collapsed?: boolean }) {
  const { colors: c, row, isRtl, dark } = useDesignTheme(); const { toggleLanguage, setThemeMode } = usePreferences();
  const { profile } = useAuth(); const router = useRouter(); const [open, setOpen] = useState(false);
  const t = (en: string, ar: string) => isRtl ? ar : en;
  return <><View style={{ minHeight: 56, paddingHorizontal: 20, flexDirection: row, alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.canvas }}>
    <Entrance key={collapsed ? 'title' : 'brand'} style={{flex:1}}>{collapsed && title ? <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{title}</AppText> : <View style={{alignSelf:isRtl?'flex-end':'flex-start'}}><BrandMark compact /></View>}</Entrance>
    <View style={{ flexDirection: row, alignItems: 'center' }}><IconButton icon="notifications-outline" label={t('Notifications', 'التنبيهات')} onPress={() => router.push('/notifications')} /><PressFeedback accessibilityRole="button" accessibilityLabel={t('Account menu', 'قائمة الحساب')} onPress={() => setOpen(true)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><AppText variant="bodyStrong">{profile?.full_name?.trim().slice(0, 1) || t('Me', 'أنا')}</AppText></PressFeedback></View>
  </View><BottomSheet open={open} onClose={() => setOpen(false)} title={t('Your space', 'مساحتك')}>
    <ListRow icon="person-outline" title={t('Profile', 'الملف الشخصي')} onPress={() => { setOpen(false); router.push('/(tabs)/profile'); }} />
    <ListRow icon="language-outline" title={t('العربية', 'English')} onPress={toggleLanguage} />
    <ListRow icon={dark ? 'sunny-outline' : 'moon-outline'} title={t(dark ? 'Light appearance' : 'Dark appearance', dark ? 'المظهر الفاتح' : 'المظهر الداكن')} onPress={() => setThemeMode(dark ? 'light' : 'dark')} />
    <ListRow icon="settings-outline" title={t('Settings', 'الإعدادات')} onPress={() => { setOpen(false); router.push('/settings'); }} last />
  </BottomSheet></>;
}

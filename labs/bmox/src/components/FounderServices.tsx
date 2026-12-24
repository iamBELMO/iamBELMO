import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';

import { FOUNDER_TELEGRAM_HANDLE, FOUNDER_TELEGRAM_URL } from '@/constants/brand';
import { usePreferences } from '@/providers/PreferencesProvider';

export function TelegramContact() {
  const { language } = usePreferences();
  const ar = language === 'ar';
  const [failed, setFailed] = useState(false);
  const open = () => {
    setFailed(false);
    // Opens only the supplied public link. No user/profile content is attached.
    void Linking.openURL(FOUNDER_TELEGRAM_URL).catch(() => setFailed(true));
  };
  return <View style={{ gap: 8 }}>
    <AppButton label={ar ? 'تواصل عبر تيليجرام' : 'Contact on Telegram'} icon="paper-plane-outline" onPress={open} />
    {failed ? <AppText accessibilityLiveRegion="polite" tone="secondary">{ar ? 'تعذّر فتح الرابط. انسخه وافتحه في المتصفح:' : 'Could not open the link. Copy it into your browser:'}</AppText> : null}
    {failed ? <AppText selectable>{FOUNDER_TELEGRAM_URL}</AppText> : null}
  </View>;
}

export function FounderServicesCard() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { language, isRtl } = usePreferences();
  const ar = language === 'ar';
  const router = useRouter();
  return <View style={s.card}>
    <View style={[s.heading, isRtl && s.rtl]}>
      <View style={s.mark}><Ionicons name="code-slash-outline" size={24} color={Colors.accentText} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="eyebrow" tone="accent">BELMO LABS</AppText>
        <AppText variant="h3">{ar ? 'خدمات محمد · مؤسس BMOX' : 'Services by Mohammad · BMOX founder'}</AppText>
      </View>
    </View>
    <AppText variant="h2">{ar ? 'عندك فكرة؟ خلّينا نحكي عنها.' : 'Have an idea? Let’s talk about it.'}</AppText>
    <AppText tone="secondary">{ar ? 'تطوير مواقع وتطبيقات، وحلول ذكاء اصطناعي وأتمتة. احكيلي عن مشروعك عبر تيليجرام.' : 'Websites, applications, AI and automation. Tell me about your project on Telegram.'}</AppText>
    <View style={[s.actions, isRtl && s.rtl]}>
      <AppButton label={ar ? 'استعرض الخدمات' : 'Explore services'} variant="outline" onPress={() => router.push('/founder-services')} />
      <TelegramContact />
    </View>
    <AppText variant="caption" tone="tertiary">{ar ? 'خدمات شخصية اختيارية من مؤسس المنصة' : 'Optional independent services from the founder'} · {FOUNDER_TELEGRAM_HANDLE}</AppText>
  </View>;
}
const useS = createThemedStyles(Colors => ({
  card: { marginVertical: 24, padding: 24, gap: 16, borderRadius: 24, borderWidth: 1, borderColor: Colors.lineStrong, backgroundColor: Colors.surface },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  mark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: Colors.surfaceMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' },
  rtl: { flexDirection: 'row-reverse' },
}));

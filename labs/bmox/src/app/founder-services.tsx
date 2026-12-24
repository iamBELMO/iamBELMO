import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { View, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CareerCard, CareerPage } from '@/components/CareerUi';
import { TelegramContact } from '@/components/FounderServices';
import { LanguageToggle } from '@/components/LanguageToggle';
import { AppText } from '@/components/Typography';

import { FOUNDER_TELEGRAM_HANDLE } from '@/constants/brand';
import { usePreferences } from '@/providers/PreferencesProvider';

const SERVICES = [
  { icon: 'globe-outline', en: 'Websites', ar: 'المواقع الإلكترونية', detail: 'Tell me about your website, its audience and the pages you need.', detailAr: 'احكيلي عن فكرة موقعك، جمهوره والصفحات اللي بتحتاجها.' },
  { icon: 'phone-portrait-outline', en: 'Applications', ar: 'التطبيقات', detail: 'Discuss your app idea, its core features and the devices it should support.', detailAr: 'ناقش فكرة تطبيقك، ميزاته الأساسية والأجهزة اللي بدك يشتغل عليها.' },
  { icon: 'git-network-outline', en: 'AI & automation', ar: 'الذكاء الاصطناعي والأتمتة', detail: 'Explore how to simplify a repetitive task or build an AI-powered tool for your workflow.', detailAr: 'خلّينا ندرس كيف نبسّط مهمة متكررة أو نبني أداة ذكاء اصطناعي تناسب شغلك.' },
] as const;

export default function FounderServicesScreen() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { language, isRtl } = usePreferences();
  const ar = language === 'ar';
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  return <CareerPage title={ar ? 'خدمات محمد' : 'Services by Mohammad'}>
    <View style={{ alignSelf: isRtl ? 'flex-start' : 'flex-end' }}><LanguageToggle /></View>
    <View style={s.hero}>
      <AppText variant="eyebrow" style={{ color: '#DDEAAD' }}>BELMO LABS / MOHAMMAD</AppText>
      <AppText variant="h1" style={{ color: '#FFFFFF' }}>{ar ? 'فكرتك تستاهل بداية مرتبة.' : 'Give your idea a thoughtful start.'}</AppText>
      <AppText style={{ color: '#D3DCC9' }}>{ar ? 'أنا محمد، مؤسس BMOX. من خلال BELMO LABS، تواصل معي لمناقشة تطوير المواقع والتطبيقات وحلول الذكاء الاصطناعي والأتمتة.' : 'I’m Mohammad, the founder of BMOX. Contact me through BELMO LABS to discuss websites, applications, AI and automation.'}</AppText>
      <AppText selectable style={{ color: '#DDEAAD', textAlign: 'left', writingDirection: 'ltr' }}>{FOUNDER_TELEGRAM_HANDLE}</AppText>
    </View>
    <View style={[s.grid, wide && s.wide, wide && isRtl && s.rtl]}>
      {SERVICES.map((service, i) => <View key={service.en} style={[s.service, wide && { flex: 1 }]}>
        <View style={[s.row, isRtl && s.rtl]}><AppText variant="eyebrow" tone="tertiary">0{i + 1}</AppText><Ionicons name={service.icon} size={25} color={Colors.accentText} /></View>
        <AppText variant="h2">{ar ? service.ar : service.en}</AppText>
        <AppText tone="secondary">{ar ? service.detailAr : service.detail}</AppText>
      </View>)}
    </View>
    <CareerCard title={ar ? 'كيف نبدأ؟' : 'How do we start?'}>
      <AppText>{ar ? 'ابعثلي وصفًا مختصرًا للفكرة، أهم الميزات، والموعد اللي بتستهدفه. بنناقش التفاصيل والنطاق والتكلفة قبل الاتفاق.' : 'Send a short description, your main requirements and your target date. We’ll discuss scope, timing and cost before agreeing on the work.'}</AppText>
      <TelegramContact />
      <AppText variant="caption" tone="secondary">{ar ? 'يفتح الرابط تيليجرام أو صفحته في المتصفح؛ أنت تختار إرسال الرسالة.' : 'The link opens Telegram or its web page; you choose whether to send a message.'}</AppText>
    </CareerCard>
    <AppText variant="caption" tone="secondary">{ar ? 'هذه خدمات شخصية اختيارية من محمد، منفصلة عن التقديم للوظائف. طلب الخدمة لا يمنح أولوية أو ضمانًا للتوظيف على BMOX.' : 'These are optional independent services from Mohammad, separate from job applications. Requesting a service does not provide hiring priority or a job guarantee on BMOX.'}</AppText>
  </CareerPage>;
}
const useS = createThemedStyles(Colors => ({
  hero: { padding: 26, gap: 20, borderRadius: 26, backgroundColor: '#132F35' },
  grid: { gap: 14 }, wide: { flexDirection: 'row', alignItems: 'stretch' }, rtl: { flexDirection: 'row-reverse' },
  service: { minWidth: 0, padding: 24, gap: 16, borderWidth: 1, borderColor: Colors.line, borderRadius: 20, backgroundColor: Colors.surface },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));

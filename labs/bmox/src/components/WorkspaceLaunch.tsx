import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/Typography';
import { AppButton, type IconName } from '@/components/Buttons';
import { useDesignTheme } from '@/design/useDesignTheme';
import { ListRow } from '@/design/Primitives';
import { useQuietMotion } from '@/design/Motion';
export function WorkspaceLaunch({ name, completion }: { name: string; completion: number }) {
  const router = useRouter(); const { width } = useWindowDimensions(); const { colors: c, isRtl, row } = useDesignTheme(); const wide = width >= 1050;
  const t = (en: string, ar: string) => isRtl ? ar : en; const quiet = useQuietMotion();
  const progress = useSharedValue(completion / 100);
  useEffect(() => { progress.value = withTiming(completion / 100, { duration: quiet ? 0 : 320 }); }, [completion, progress, quiet]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const paths: { href: Href; icon: IconName; title: string; sub: string }[] = [
    { href: '/applications', icon: 'file-tray-outline', title: t('Your applications', 'طلباتك'), sub: t('Follow every next step', 'تابع كل خطوة قادمة') },
    { href: '/calendar', icon: 'calendar-outline', title: t('Interview calendar', 'تقويم المقابلات'), sub: t('Make time for what’s next', 'رتّب وقتك للخطوة القادمة') },
    { href: '/challenges', icon: 'trophy-outline', title: t('Practice challenges', 'تحديات مهنية'), sub: t('Put your skills to work', 'حوّل مهاراتك إلى أعمال ملموسة') },
  ];
  return <View style={{ flexDirection: wide ? row : 'column', gap: 20 }}>
    <View style={{ flex: 1, borderRadius: 32, backgroundColor: c.ink, overflow: 'hidden', padding: wide ? 32 : 24, gap: 20 }}>
      <LinearGradient colors={['#20321E', '#334B2C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <View accessible={false} style={{ position: 'absolute', width: 260, height: 340, borderRadius: 130, borderWidth: 1, borderColor: '#516447', top: -180, right: -90, transform: [{ rotate: '-25deg' }] }} />
      <AppText variant="eyebrow" style={{ color: '#DDEAAD' }}>{t('YOUR NEXT CHAPTER', 'فصلك القادم')}</AppText>
      <AppText variant="bodyStrong" style={{ color: '#D3DCC9' }}>{t(`Welcome back, ${name}.`, `أهلًا بعودتك، ${name}.`)}</AppText>
      <AppText variant="h1" style={{ color: '#FFFFFF', fontSize: wide ? 38 : 30, lineHeight: wide ? 48 : 40 }}>{t('Make room\nfor what’s next.', 'امنح طموحك\nمساحةً أكبر.')}</AppText>
      <AppButton label={t('Explore opportunities', 'اكتشف الفرص')} icon={isRtl ? 'arrow-back' : 'arrow-forward'} variant="outlineInverse" onPress={() => router.push('/(tabs)/discover')} style={{ alignSelf: 'stretch' }} />
      <View style={{ gap: 10, paddingTop: 8 }}><View style={{ flexDirection: row, justifyContent: 'space-between', gap: 8 }}><AppText variant="caption" style={{ color: '#D3DCC9' }}>{t('Profile readiness', 'جاهزية الملف')}</AppText><AppText variant="caption" style={{ color: '#DDEAAD' }}>{completion}%</AppText></View><View accessibilityRole="progressbar" accessibilityLabel={t('Profile readiness', 'جاهزية الملف')} accessibilityValue={{ min: 0, max: 100, now: completion }} style={{ height: 6, borderRadius: 3, backgroundColor: '#526749', alignItems: isRtl ? 'flex-end' : 'flex-start', overflow: 'hidden' }}><Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: '#DDEAAD' }, fill]} /></View></View>
    </View>
    <View style={{ width: wide ? 320 : '100%', backgroundColor: c.surface, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: c.line, justifyContent: 'center' }}><AppText variant="eyebrow" tone="secondary">{t('KEEP MOVING', 'خطوة تلو الأخرى')}</AppText>{paths.map((path, index) => <ListRow key={String(path.href)} icon={path.icon} title={path.title} description={path.sub} onPress={() => router.push(path.href)} last={index === paths.length - 1} />)}</View>
  </View>;
}

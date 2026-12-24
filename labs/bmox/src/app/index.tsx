import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { BrandMark } from '@/components/BrandMark';
import { AppButton } from '@/components/Buttons';
import { LanguageToggle } from '@/components/LanguageToggle';
import { FounderServicesCard } from '@/components/FounderServices';
import { AppText } from '@/components/Typography';
import { CAREER_FIELDS } from '@/data/platform';
import { useAuth } from '@/providers/AuthProvider';
import { useDesignTheme } from '@/design/useDesignTheme';
import { Entrance, PressFeedback } from '@/design/Motion';
import { HorizonArt } from '@/design/HorizonArt';
import { BottomSheet } from '@/design/Overlays';
import { Card, Chip } from '@/design/Primitives';
import { SegmentedControl } from '@/design/Navigation';
import type { IconName } from '@/components/Buttons';

export default function WelcomeScreen() {
  const router = useRouter(); const { width } = useWindowDimensions(); const wide = width >= 960;
  const { colors: c, isRtl, row } = useDesignTheme(); const t = (en: string, ar: string) => isRtl ? ar : en;
  const { candidateProfile, companyWorkspace, profile, session } = useAuth();
  const [chapter, setChapter] = useState(0); const [fieldsOpen, setFieldsOpen] = useState(false);
  const openWorkspace = () => {
    if (profile?.account_type === 'company') router.replace(companyWorkspace ? '/employer' : '/onboarding/company');
    else router.replace(candidateProfile?.onboarding_completed_at ? '/(tabs)/home' : '/onboarding/candidate');
  };
  const chapters = [
    { value: '0', label: t('Your work', 'أعمالك'), title: t('Let your work open doors.', 'دع أعمالك تفتح لك الأبواب.'), body: t('Projects, experience and skills. A professional profile that grows with you, in any discipline.', 'مشاريعك وخبراتك ومهاراتك في ملف مهني ينمو معك، أيًا كان تخصصك.') },
    { value: '1', label: t('Your next', 'فرصك'), title: t('A next step that fits you.', 'خطوة قادمة تشبه طموحك.'), body: t('Explore work and training. Follow applications and stay in touch with hiring teams.', 'استكشف فرص العمل والتدريب، وتابع طلباتك وتواصل مع فرق التوظيف.') },
    { value: '2', label: t('Your ideas', 'مشاريعك'), title: t('Give your project a future.', 'امنح مشروعك بداية جديدة.'), body: t('Showcase student projects, explain the work behind them and connect with interested buyers.', 'اعرض مشاريعك، واحكِ قصة العمل وراءها، وتواصل مع المهتمين بشرائها.') },
  ];
  const nextChapter = (delta: number) => setChapter(current => Math.min(2, Math.max(0, current + delta)));
  const swipe = Gesture.Pan().activeOffsetX([-24, 24]).failOffsetY([-20, 20]).onEnd(event => { if (Math.abs(event.translationX) > 40) runOnJS(nextChapter)((event.translationX < 0 ? 1 : -1) * (isRtl ? -1 : 1)); });
  const fieldChips = CAREER_FIELDS.map(field => <Chip key={field.slug} label={isRtl ? field.nameAr : field.name} icon={field.icon as IconName} />);
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <View style={{ width: '100%', maxWidth: 1280, alignSelf: 'center', gap: wide ? 48 : 24 }}>
        <View style={{ minHeight: 56, flexDirection: row, alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderColor: c.line }}><BrandMark compact={!wide} /><View style={{ flexDirection: row, alignItems: 'center', gap: 8 }}><LanguageToggle />{!session && <AppButton label={t('Sign in', 'دخول')} variant="ghost" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signin' } })} style={{ paddingHorizontal: 8 }} />}</View></View>
        <View style={{ flexDirection: wide ? row : 'column', alignItems: wide ? 'center' : 'stretch', gap: wide ? 64 : 32 }}>
          <Entrance style={{ flex: 1, minWidth: 0, gap: 24 }}>
            <View style={{ flexDirection: row, alignItems: 'center', gap: 10 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.secondary }} /><AppText variant="eyebrow" style={{ color: c.secondary }}>{t('For students and graduates, in every field.', 'للطلبة والخريجين، في كل التخصصات.')}</AppText></View>
            <AppText variant="display" accessibilityRole="header" style={{ fontSize: wide ? 56 : 36, lineHeight: wide ? 64 : 44, letterSpacing: -1 }}>{t('Good work deserves\nto be seen.', 'شغلك يستحق\nأن يُرى.')}</AppText>
            <AppText tone="secondary" style={{ maxWidth: 480, fontSize: 17, lineHeight: 29 }}>{t('Your ambition deserves a place. Bring your projects, your people and your next opportunity together.', 'لطموحك مكان. اجمع مشاريعك وعلاقاتك وفرصتك القادمة في مساحة واحدة، من الجامعة إلى الحياة المهنية.')}</AppText>
            <View style={{ gap: 12, maxWidth: wide ? 370 : undefined }}><AppButton label={session ? t('Open my workspace', 'افتح مساحتي') : t('Start my next chapter', 'ابدأ خطوتك القادمة')} icon={isRtl ? 'arrow-back' : 'arrow-forward'} onPress={session ? openWorkspace : () => router.push({ pathname: '/auth', params: { mode: 'signup', role: 'candidate' } })} />{!session && <AppButton label={t('I’m here to hire', 'أبحث عن كفاءات للتوظيف')} variant="outline" icon="business-outline" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup', role: 'company' } })} />}</View>
            <AppText variant="caption" tone="secondary">{t('Built in Jordan. Made for your next chapter.', 'بُني في الأردن. من أجل فصلك القادم.')}</AppText>
          </Entrance>
          <Entrance delay={80} style={{ width: wide ? 460 : '100%', gap: 16 }}>
            <GestureDetector gesture={swipe}><Animated.View><HorizonArt compact={!wide} chapter={chapter} /></Animated.View></GestureDetector>
            <SegmentedControl label={t('Explore BMOX', 'تعرّف على BMOX')} options={chapters} value={String(chapter)} onChange={value => setChapter(Number(value))} />
            <View accessibilityLiveRegion="polite" style={{ minHeight: wide ? 132 : 142, gap: 6, paddingHorizontal: 8 }}><AppText variant="h3">{chapters[chapter].title}</AppText><AppText variant="caption" tone="secondary">{chapters[chapter].body}</AppText></View>
          </Entrance>
        </View>
        <Card style={{ backgroundColor: c.canvas, borderColor: c.line, flexDirection: wide ? row : 'column', alignItems: wide ? 'center' : 'stretch', gap: 24 }}><View style={{ flex: 1, gap: 8 }}><AppText variant="eyebrow" tone="accent">{t('EVERY DISCIPLINE. ONE COMMUNITY.', 'كل التخصصات. مجتمع واحد.')}</AppText><AppText variant="h2">{t('Your field belongs here.', 'لتخصصك مساحة هنا.')}</AppText><AppText tone="secondary">{t('Health, engineering, arts, education and everything in between.', 'الصحة والهندسة والفنون والتربية وسائر التخصصات الجامعية.')}</AppText></View><AppButton variant="outline" icon="school-outline" label={t('Explore all disciplines', 'تعرّف على كل التخصصات')} onPress={() => setFieldsOpen(true)} /></Card>
        <View style={{ flexDirection: wide ? row : 'column', gap: 16 }}>{chapters.map((item) => <View key={item.value} style={{ flex: 1, gap: 12, borderTopWidth: 1, borderColor: c.lineStrong, paddingTop: 20 }}><AppText variant="h3">{item.title}</AppText><AppText tone="secondary">{item.body}</AppText></View>)}</View>
        <FounderServicesCard />
        <View style={{ flexDirection: row, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20, borderTopWidth: 1, borderColor: c.line, paddingTop: 24 }}><BrandMark compact /><PressFeedback accessibilityRole="button" onPress={() => setFieldsOpen(true)} style={{ minHeight: 48, justifyContent: 'center' }}><AppText variant="caption" tone="secondary">{t('Made for your next chapter.', 'من أجل فصلك القادم.')}</AppText></PressFeedback></View>
      </View>
    </ScrollView>
    <BottomSheet open={fieldsOpen} onClose={() => setFieldsOpen(false)} title={t('Your field belongs here.', 'لتخصصك مساحة هنا.')}><AppText tone="secondary">{t('For students and graduates across Jordan. Opportunities appear as employers publish them.', 'لطلاب الأردن وخريجيه. تظهر الفرص عندما تنشرها الجهات المعلنة.')}</AppText><View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>{fieldChips}</View><AppButton label={t('Done', 'تم')} onPress={() => setFieldsOpen(false)} /></BottomSheet>
  </SafeAreaView>;
}

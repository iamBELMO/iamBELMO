# BMOX 16 — Open Horizon / أفق جديد

تحديث واجهة فعلي مبني على BMOX 15، مع الحفاظ على منطق التسجيل، البحث، الرسائل، السوق، المشاريع وصلاحيات الإدارة.

## a. الاتجاه البصري والفكرة

**أفق جديد — Open Horizon**

مساحات حجرية دافئة، وإطار مفتوح يرمز إلى بداية جديدة بدل ازدحام الزخارف.
الزيتون يمنح الواجهة ثقلًا وثقة، ولمسة البتراء تضيف الدفء، واللون الليموني يوجّه الانتباه.
هوية أردنية معاصرة تُرى في اللون والملمس والإيقاع، مع الحفاظ على شعار BMOX الحالي.

**Tagline:** Make room for what's next.

**Brand line:** Built in Jordan. Made for your next chapter.

القرارات: IBM Plex Sans Arabic للعربية، وManrope للإنجليزية؛ Ionicons Outline بوصفه مجموعة الأيقونات الوحيدة الموجودة أصلًا في المشروع. أيقونات اتجاهية معكوسة عند العربية، وأيقونات العلامات والصور تبقى باتجاهها الأصلي. الرسوم هندسية: بوابة مفتوحة، طبقات أفق، وضوء دائري، بدون صور مخزنية أو عدّادات وهمية. ألوان حالات النظام لا تعتمد على اللون وحده؛ ترافقها أيقونات ونصوص.

### لوحة الألوان

| الدور | Light | Dark |
|---|---|---|
| Primary / زيتون | `#334B2C` | `#CBE6AD` |
| On primary | `#FFFFFF` | `#192619` |
| Primary soft | `#E5ECD9` | `#2D4024` |
| Secondary / بترا | `#884B3D` | `#E9AE9C` |
| Secondary soft | `#F4E4DC` | `#412E28` |
| Accent / ضوء | `#DDEAAD` | `#DDEAAD` |
| On accent | `#25341F` | `#25341F` |
| Background | `#F5F3EC` | `#121912` |
| Surface | `#FFFDF7` | `#1B251A` |
| Muted surface | `#EBE9DF` | `#2B3526` |
| Elevated surface | `#FFFFFF` | `#253021` |
| Text | `#202B22` | `#F1F2E8` |
| Secondary text | `#53614F` | `#C0CBB6` |
| Tertiary text | `#606959` | `#A7B69D` |
| Decorative border | `#D7DCCE` | `#394332` |
| Input boundary | `#7A856F` | `#7F8E73` |
| Focus | `#536B38` | `#DDEAAD` |
| Success / soft | `#236344` / `#E4F0E7` | `#9ED5B1` / `#203B2A` |
| Warning / soft | `#79510C` / `#FBEDCD` | `#EDCB87` / `#3D321B` |
| Error / soft | `#AD3F39` / `#FBE9E5` | `#F3AAA2` / `#412B27` |
| Disabled / label | `#E1E3D9` / `#646F5E` | `#364030` / `#ADBAA2` |

الحدود الهادئة للبطاقات زخرفية. الحقول والتحديد بلوحة المفاتيح يستعملان حدودًا أقوى. أقل تباين للنصوص الأساسية والثانوية والثالثية على الأسطح الأربعة في الاختبار: **4.71:1**؛ تم فحص أزواج ألوان الحالات والأزرار أيضًا. هذا فحص رموز النظام، وليس ادعاء تدقيق وصول شامل لكل شاشة على الأجهزة.

### الخط والمسافات

| المستوى | الحجم dp | الوزن | line-height EN | line-height AR |
|---|---:|---:|---:|---:|
| Display | 48 | 700 | 58 | 76.8 |
| H1 | 32 | 700 | 42 | 51.2 |
| H2 | 24 | 600 | 34 | 38.4 |
| H3 | 19 | 600 | 28 | 30.4 |
| Body | 16 | 400 | 26 | 26 |
| Body strong | 16 | 600 | 26 | 26 |
| Caption | 13 | 500 | 20 | 20.8 |
| Eyebrow | 11 | 600 | 18 | 18 |
| Button | 15 | 600 | 24 | 24 |

العربية بدون تباعد حروف. ارتفاع السطر يساوي أكبر قيمة بين ارتفاع المستوى و1.6 من حجم الخط. لا يُعطّل تكبير الخط. شاشة البداية تتدرج من 36/42 على الهواتف إلى 64 على الشاشات الواسعة. العناوين تتلفّ بدل الاقتصاص، والبريد وكلمة المرور يظلان LTR.

شبكة 4 نقاط: **4، 8، 12، 16، 20، 24، 32، 40، 48، 64، 80، 96**. هوامش الهاتف 16–24، وعرض المحتوى الأقصى 1160. نصف القطر: 6، 10، 16، 24، 32؛ البيضاوي 999. الأزرار 52dp، وأهداف اللمس الأساسية 48dp. حدود 1dp، وتركيز 2dp داخل الحقول و3px على الويب. ظلال خفيفة للبطاقات ودرجة أعلى للطبقات العائمة؛ لا ظل ثقيل لكل عنصر.

### الحركة

- الظهور 320ms، وتأخير متدرج لا يتجاوز 120ms.
- ضغط 0.975 مع spring: damping 20، stiffness 420، mass 0.5.
- الحركة المشتركة للمؤشر: damping 24، stiffness 280، mass 0.8؛ المؤشر نفسه يتحرك بين التبويبات والخيارات.
- سحب النافذة من المقبض؛ الإغلاق بعد 110dp أو سرعة 750dp/s؛ يوجد زر إغلاق ومسار Back أيضًا.
- لا توجد حركة خلفيات مستمرة؛ Skeleton يتوقف مع تقليل الحركة. Haptics على الهاتف فقط، وفشله لا يمنع الإجراء.
- Blur محدود بشريط التنقل على iOS والويب. Android يستخدم سطحًا معتمًا؛ blur التجريبي غير مفعّل.
- 60fps **هدف تصميم يحتاج قياسًا على جهاز فعلي**. معظم الحركة transform/opacity على Reanimated. عرض تقدم الملف يتغير قليلًا عند تحميل النسبة.
- لم أفعّل `sharedTransitionTag`: الوثائق تصفه بالتجريبي، ولا يدعم الويب/تبويبات التنقل بالطريقة المطلوبة. الانتقالات المشتركة هنا مؤشرات مستمرة مستقرة داخل الواجهة، وليست مشاركة عناصر تجريبية بين شاشتين.

## b. theme.ts الكامل

المسار: `src/constants/theme.ts`. أسماء التوافق القديمة مثل violet تبقى لعدم كسر الشاشات الموجودة؛ قيمها من هوية الزيتون الجديدة. لا تستخدم `Colors` الثابت لإنشاء شاشات جديدة؛ استخدم `useDesignTheme` و`createThemedStyles` للتغيير المباشر دون إعادة تحميل.


### `src/constants/theme.ts`

```ts
import '@/lib/installStorage';
import { Appearance, Platform, type TextStyle, type ViewStyle } from 'react-native';

/** BMOX 16 · Open Horizon / أفق جديد. All measurements are density-independent. */
export type ThemeMode = 'system' | 'light' | 'dark';
export type ContentLanguage = 'en' | 'ar';
export const THEME_STORAGE_KEY = 'bmox:theme-mode';
export const LANGUAGE_STORAGE_KEY = 'bmox:content-language';

export const LightColors = {
  primary: '#334B2C', onPrimary: '#FFFFFF', primarySoft: '#E5ECD9',
  secondary: '#884B3D', secondarySoft: '#F4E4DC', accent: '#DDEAAD', onAccent: '#25341F',
  canvas: '#F5F3EC', surface: '#FFFDF7', surfaceMuted: '#EBE9DF', surfaceElevated: '#FFFFFF',
  text: '#202B22', textSecondary: '#53614F', textTertiary: '#606959',
  line: '#D7DCCE', lineStrong: '#7A856F', focus: '#536B38',
  success: '#236344', successSoft: '#E4F0E7', warning: '#79510C', warningSoft: '#FBEDCD',
  danger: '#AD3F39', dangerSoft: '#FBE9E5',
  disabled: '#E1E3D9', onDisabled: '#646F5E',
  ink: '#20321E', inkSoft: '#30482B', white: '#FFFFFF',
  // Compatibility names keep every existing feature on the same design system.
  lime: '#334B2C', limeDeep: '#253C20', violet: '#334B2C', violetSoft: '#E5ECD9',
  cyan: '#466955', blueSoft: '#E4EDE5', copper: '#884B3D', copperSoft: '#F4E4DC',
  accentText: '#334B2C', scrim: 'rgba(15,25,15,0.48)', glass: 'rgba(255,253,247,0.92)',
} as const;
export type AppColors = { [K in keyof typeof LightColors]: string };
export const DarkColors: AppColors = {
  primary: '#CBE6AD', onPrimary: '#192619', primarySoft: '#2D4024',
  secondary: '#E9AE9C', secondarySoft: '#412E28', accent: '#DDEAAD', onAccent: '#25341F',
  canvas: '#121912', surface: '#1B251A', surfaceMuted: '#2B3526', surfaceElevated: '#253021',
  text: '#F1F2E8', textSecondary: '#C0CBB6', textTertiary: '#A7B69D',
  line: '#394332', lineStrong: '#7F8E73', focus: '#DDEAAD',
  success: '#9ED5B1', successSoft: '#203B2A', warning: '#EDCB87', warningSoft: '#3D321B',
  danger: '#F3AAA2', dangerSoft: '#412B27', disabled: '#364030', onDisabled: '#ADBAA2',
  ink: '#20321E', inkSoft: '#30482B', white: '#FFFFFF',
  lime: '#48643B', limeDeep: '#334B2C', violet: '#48643B', violetSoft: '#2D4024',
  cyan: '#AFD0BB', blueSoft: '#293D2D', copper: '#E9AE9C', copperSoft: '#412E28',
  accentText: '#CBE6AD', scrim: 'rgba(4,10,4,0.7)', glass: 'rgba(27,37,26,0.94)',
};
export function resolveColors(mode: ThemeMode, system: 'light' | 'dark' | null | undefined): AppColors {
  return (mode === 'system' ? system : mode) === 'dark' ? DarkColors : LightColors;
}
function readThemeMode(): ThemeMode {
  try { const saved = globalThis.localStorage?.getItem(THEME_STORAGE_KEY); return saved === 'light' || saved === 'dark' ? saved : 'system'; }
  catch { return 'system'; }
}
export const InitialThemeMode = readThemeMode();
export const IsDarkTheme = (InitialThemeMode === 'system' ? Appearance.getColorScheme() : InitialThemeMode) === 'dark';
/** Only for non-reactive legacy code. Components use useDesignTheme(). */
export const Colors: AppColors = resolveColors(InitialThemeMode, Appearance.getColorScheme());
export const Spacing = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 20: 80, 24: 96 } as const;
export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;
export const Radius = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32, portal: 160, pill: 999 } as const;
export const Border = { hairline: 1, focus: 2 } as const;
export const Font = {
  regular: 'Manrope_400Regular', medium: 'Manrope_500Medium', semibold: 'Manrope_600SemiBold', bold: 'Manrope_700Bold',
} as const;
export const ArabicFont = {
  regular: 'IBMPlexSansArabic_400Regular', medium: 'IBMPlexSansArabic_500Medium', semibold: 'IBMPlexSansArabic_600SemiBold', bold: 'IBMPlexSansArabic_700Bold',
} as const;
export const TypeScale = {
  display: { fontSize: 48, lineHeight: 58, fontWeight: '700', letterSpacing: -1.8 },
  h1: { fontSize: 32, lineHeight: 42, fontWeight: '700', letterSpacing: -1 },
  h2: { fontSize: 24, lineHeight: 34, fontWeight: '600', letterSpacing: -0.5 },
  h3: { fontSize: 19, lineHeight: 28, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 26, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 26, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
  eyebrow: { fontSize: 11, lineHeight: 18, fontWeight: '600', letterSpacing: 1.6 },
  button: { fontSize: 15, lineHeight: 24, fontWeight: '600' },
} satisfies Record<string, TextStyle>;
export const Motion = { fast: 140, normal: 220, enter: 320, spring: { damping: 24, stiffness: 280, mass: 0.8 }, press: { damping: 20, stiffness: 420, mass: 0.5 } } as const;
export function elevation(dark = false, level: 'card' | 'floating' = 'card'): ViewStyle {
  const floating = level === 'floating';
  return Platform.select<ViewStyle>({
    ios: { shadowColor: '#152310', shadowOffset: { width: 0, height: floating ? 12 : 4 }, shadowOpacity: dark ? 0.24 : 0.08, shadowRadius: floating ? 24 : 14 },
    android: { elevation: floating ? 8 : 2 },
    default: { boxShadow: `0 ${floating ? 12 : 4}px ${floating ? 32 : 20}px rgba(15,30,10,${dark ? 0.28 : 0.08})` },
  }) ?? {};
}
export const Shadow = elevation(IsDarkTheme);
export const ContentWidth = 1160;
export const Layout = { minTouch: 48, compact: 380, tablet: 768, desktop: 1100, gutter: 20, maxWidth: 1160 } as const;

/** RN Web uses writingDirection, Yoga uses direction. Explicit layout direction prevents double RTL mirroring. */
export const LtrLayout: ViewStyle = Platform.OS === 'web' ? ({ writingDirection: 'ltr' } as ViewStyle) : { direction: 'ltr' };
```


## c. مكتبة المكوّنات الكاملة

كل الملفات التالية فعلية ومتصلة بالمشروع. `Buttons` و`PlatformUi` يحتفظان بعقود الاستخدام الموجودة؛ جميع الشاشات القديمة تحصل على النسق الجديد. لم تُضف خدمة خلفية أو مسارًا عامًا تجريبيًا. Toast متاح للمطور، ولا يحوّل أخطاء الخادم إلى رسائل نجاح. اللغة المحفوظة لها الأولوية؛ أول تشغيل جديد يبدأ بالعربية.


### `src/design/useDesignTheme.ts`

```ts
import { useMemo } from 'react';
import { StyleSheet, Platform, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { resolveColors, ArabicFont, Font, type AppColors } from '@/constants/theme';
import { useDesignFonts } from './Fonts';
import { usePreferences } from '@/providers/PreferencesProvider';

export function useDesignTheme() {
  const { themeMode, language, isRtl } = usePreferences();
  const system = useColorScheme();
  const dark = (themeMode === 'system' ? system : themeMode) === 'dark';
  return { colors: resolveColors(themeMode, system), dark, language, isRtl, row: isRtl ? 'row-reverse' as const : 'row' as const };
}
/** Each sheet is created once per palette, with a React subscription: no page reload or lost form state. */
export function createThemedStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(factory: (colors: AppColors) => T) {
  return function useThemedStyles(): T {
    const { colors, isRtl } = useDesignTheme(); const fonts = useDesignFonts();
    return useMemo(() => {
      const styles = factory(colors);
      for (const key of Object.keys(styles)) {
        const style = styles[key] as ViewStyle & TextStyle;
        if (isRtl && style.direction !== 'ltr' && style.flexDirection === 'row') style.flexDirection = 'row-reverse';
        if (isRtl && style.direction !== 'ltr') {
          if (style.marginStart !== undefined) { style.marginRight = style.marginStart; delete style.marginStart; }
          if (style.marginEnd !== undefined) { style.marginLeft = style.marginEnd; delete style.marginEnd; }
        }
        if (Platform.OS === 'web' && style.direction) { style.writingDirection = style.direction === 'inherit' ? 'auto' : style.direction; delete style.direction; }
        if (/input|editor/i.test(key)) {
          style.textAlign = isRtl ? 'right' : 'left';
          if (fonts) style.fontFamily = isRtl ? ArabicFont.regular : Font.regular;
          style.fontSize = Math.max(style.fontSize ?? 16, 16);
        }
      }
      return StyleSheet.create(styles);
    }, [colors, isRtl, fonts]);
  };
}
```


### `src/design/Fonts.tsx`

```tsx
import { createContext, useContext, type PropsWithChildren } from 'react';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
const FontContext = createContext(false);
export function DesignFonts({ children }: PropsWithChildren) {
  const [ready] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold });
  // A failed font download never blocks login. Bundled fonts replace a readable system fallback.
  return <FontContext.Provider value={ready}>{children}</FontContext.Provider>;
}
export const useDesignFonts = () => useContext(FontContext);
```


### `src/providers/PreferencesProvider.tsx`

```tsx
import {
  ContentLanguage,
  InitialThemeMode,
  LANGUAGE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  ThemeMode,
  resolveColors,
} from '@/constants/theme';
import { translateInterfaceText } from '@/i18n/translations';
import {
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

type CopyKey =
  | 'home'
  | 'discover'
  | 'matches'
  | 'inbox'
  | 'profile'
  | 'settings'
  | 'appearance'
  | 'language'
  | 'system'
  | 'light'
  | 'dark'
  | 'english'
  | 'arabic'
  | 'translateArabic'
  | 'showEnglish'
  | 'careerConcierge';

const COPY: Record<ContentLanguage, Record<CopyKey, string>> = {
  en: {
    home: 'Home',
    discover: 'Discover',
    matches: 'Matches',
    inbox: 'Inbox',
    profile: 'Profile',
    settings: 'Settings',
    appearance: 'Appearance',
    language: 'Content language',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    english: 'English',
    arabic: 'Arabic',
    translateArabic: 'Translate to Arabic',
    showEnglish: 'Show English',
    careerConcierge: 'Career concierge',
  },
  ar: {
    home: 'الرئيسية',
    discover: 'اكتشف',
    matches: 'التطابقات',
    inbox: 'الرسائل',
    profile: 'الملف',
    settings: 'الإعدادات',
    appearance: 'المظهر',
    language: 'لغة المحتوى',
    system: 'حسب الجهاز',
    light: 'فاتح',
    dark: 'داكن',
    english: 'الإنجليزية',
    arabic: 'العربية',
    translateArabic: 'ترجمة إلى العربية',
    showEnglish: 'عرض الإنجليزية',
    careerConcierge: 'مساعدك المهني',
  },
};

function getInitialLanguage(): ContentLanguage {
  try {
    const saved = globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Fall through to the device locale.
  }
  return 'ar';
}

type PreferencesContextValue = {
  themeMode: ThemeMode;
  language: ContentLanguage;
  isRtl: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (language: ContentLanguage) => void;
  toggleLanguage: () => void;
  translate: (value: string) => string;
  t: (key: CopyKey) => string;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(InitialThemeMode);
  const [language, setLanguageState] = useState<ContentLanguage>(getInitialLanguage);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    try { globalThis.localStorage?.setItem(THEME_STORAGE_KEY, mode); } catch {}
    if (Platform.OS !== 'web' && typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(mode === 'system' ? null : mode);
    }
    setThemeModeState(mode);

  }, []);

  const setLanguage = useCallback((nextLanguage: ContentLanguage) => {
    try { globalThis.localStorage?.setItem(LANGUAGE_STORAGE_KEY, nextLanguage); } catch {}
    setLanguageState(nextLanguage);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  }, [language, setLanguage]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    const colors = resolveColors(themeMode, scheme);
    for (const key of ['focus', 'surface', 'text', 'lineStrong', 'primarySoft', 'accentText', 'dangerSoft', 'danger'] as const) document.documentElement.style.setProperty(`--bmox-${key}`, colors[key]);
    document.documentElement.style.colorScheme = (themeMode === 'system' ? scheme : themeMode) === 'dark' ? 'dark' : 'light';
  }, [language, themeMode, scheme]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      themeMode,
      language,
      isRtl: language === 'ar',
      setThemeMode,
      setLanguage,
      toggleLanguage,
      translate: (text) => translateInterfaceText(text, language),
      t: (key) => COPY[language][key],
    }),
    [language, setLanguage, setThemeMode, themeMode, toggleLanguage],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider.');
  return value;
}
```


### `src/components/Typography.tsx`

```tsx
import { Children } from 'react';
import { Text, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { ArabicFont, Font, TypeScale } from '@/constants/theme';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useDesignFonts } from '@/design/Fonts';
import { useDesignTheme } from '@/design/useDesignTheme';
export type AppTextProps = TextProps & { variant?: keyof typeof TypeScale; tone?: 'default' | 'secondary' | 'tertiary' | 'inverse' | 'accent' };
export function AppText({ children, variant = 'body', tone = 'default', style, ...props }: AppTextProps) {
  const { isRtl, translate } = usePreferences();
  const { colors } = useDesignTheme(); const fontsReady = useDesignFonts();
  const flattened = StyleSheet.flatten([TypeScale[variant], style]) as TextStyle;
  const weight = Number(flattened.fontWeight ?? 400);
  const family = isRtl ? ArabicFont : Font;
  const font = weight >= 700 ? family.bold : weight >= 600 ? family.semibold : weight >= 500 ? family.medium : family.regular;
  const color = { default: colors.text, secondary: colors.textSecondary, tertiary: colors.textTertiary, inverse: colors.white, accent: colors.accentText }[tone];
  return <Text {...props} aria-live={props['aria-live'] ?? (props.accessibilityLiveRegion === 'none' ? 'off' : props.accessibilityLiveRegion)} style={[{ color, textAlign: isRtl ? 'right' : 'left', writingDirection: isRtl ? 'rtl' : 'ltr' }, TypeScale[variant], style,
    isRtl && { letterSpacing: 0, lineHeight: Math.max(flattened.lineHeight ?? 0, (flattened.fontSize ?? 16) * 1.6) },
    fontsReady && { fontFamily: font, fontWeight: '400' }]}>
    {Children.map(children, child => typeof child === 'string' ? translate(child) : child)}
  </Text>;
}
```


### `src/design/Motion.tsx`

```tsx
import { useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, ReduceMotion, useAnimatedStyle, useSharedValue, useReducedMotion, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Motion } from '@/constants/theme';
export function useQuietMotion() {
  const initial = useReducedMotion();
  const [quiet, setQuiet] = useState(initial);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setQuiet(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setQuiet);
    return () => { active = false; subscription.remove(); };
  }, []);
  return quiet;
}
export function tapFeedback(kind: 'selection' | 'success' = 'selection') {
  if (Platform.OS === 'web') return;
  const feedback = kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync();
  void feedback.catch(() => {});
}
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function PressFeedback({ style, onPressIn, onPressOut, onHoverIn, onHoverOut, onPress, disabled, haptic = true, ...props }: PressableProps & { haptic?: boolean }) {
  const scale = useSharedValue(1); const quiet = useQuietMotion(); const [pressed, setPressed] = useState(false); const [hovered, setHovered] = useState(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <AnimatedPressable {...props} disabled={disabled}
    onHoverIn={event => { setHovered(true); onHoverIn?.(event); }}
    onHoverOut={event => { setHovered(false); onHoverOut?.(event); }}
    onPressIn={event => { setPressed(true); if (!quiet) scale.value = withSpring(0.975, Motion.press); onPressIn?.(event); }}
    onPressOut={event => { setPressed(false); scale.value = withSpring(1, Motion.press); onPressOut?.(event); }}
    onPress={event => { if (haptic && !disabled) tapFeedback(); onPress?.(event); }}
    style={[typeof style === 'function' ? style({ pressed, hovered }) : style, animated]} />;
}
export function Entrance({ children, delay = 0, style }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const quiet = useQuietMotion();
  return <Animated.View entering={quiet ? undefined : FadeInDown.duration(Motion.enter).delay(Math.min(delay, 120)).reduceMotion(ReduceMotion.System)} style={style}>{children}</Animated.View>;
}
```


### `src/components/Buttons.tsx`

```tsx
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from './Typography';
import { usePreferences } from '@/providers/PreferencesProvider';
import { PressFeedback } from '@/design/Motion';
import { useDesignTheme } from '@/design/useDesignTheme';
export type IconName = keyof typeof Ionicons.glyphMap;
export type ButtonProps = { label: string; onPress: () => void; variant?: 'lime' | 'primary' | 'secondary' | 'dark' | 'outline' | 'outlineInverse' | 'ghost'; icon?: IconName; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string };
export function AppButton({ label, onPress, variant = 'primary', icon, disabled, loading, style, accessibilityLabel }: ButtonProps) {
  const { colors: c, row } = useDesignTheme(); const { translate } = usePreferences();
  const solid = ['primary', 'lime', 'dark'].includes(variant); const inverse = variant === 'outlineInverse';
  const backgroundColor = disabled ? c.disabled : variant === 'dark' ? c.ink : solid ? c.primary : variant === 'secondary' ? c.primarySoft : 'transparent';
  const color = disabled ? c.onDisabled : variant === 'dark' || inverse ? c.white : solid ? c.onPrimary : c.accentText;
  return <PressFeedback aria-busy={!!loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? translate(label)} accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }} disabled={disabled || loading} onPress={onPress}
    style={[{ minHeight: 52, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor, borderWidth: 1, borderColor: variant === 'outline' ? c.lineStrong : inverse ? '#A9B99D' : 'transparent' }, style]}>
    <View style={{ flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Ionicons name={icon} size={20} color={color} /> : null}
      <AppText variant="button" style={{ color, textAlign: 'center', flexShrink: 1 }}>{label}</AppText>
    </View>
  </PressFeedback>;
}
export function IconButton({ icon, onPress, inverse = false, label, selected = false }: { icon: IconName; onPress: () => void; inverse?: boolean; label: string; selected?: boolean }) {
  const { colors: c } = useDesignTheme(); const { translate } = usePreferences();
  return <PressFeedback accessibilityRole="button" accessibilityLabel={translate(label)} accessibilityState={{ selected }} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: inverse ? '#A9B99D' : c.line, backgroundColor: selected ? c.primarySoft : inverse ? 'transparent' : c.surface }}>
    <Ionicons name={icon} size={22} color={inverse ? c.white : c.text} />
  </PressFeedback>;
}
```


### `src/design/Primitives.tsx`

```tsx
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from '@/components/Typography';
import { AppButton, IconButton, type IconName } from '@/components/Buttons';
import { ArabicFont, Font, Radius, elevation } from '@/constants/theme';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useDesignTheme } from './useDesignTheme';
import { useDesignFonts } from './Fonts';
import { PressFeedback } from './Motion';

export function Card({ children, style, elevated = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; elevated?: boolean }) {
  const { colors: c, dark } = useDesignTheme();
  return <View style={[{ padding: 24, gap: 16, borderRadius: Radius.lg, borderWidth: 1, borderColor: c.line, backgroundColor: elevated ? c.surfaceElevated : c.surface }, elevated && elevation(dark), style]}>{children}</View>;
}
export function Input({ label, helper, error, leadingIcon, trailing, style, ...props }: TextInputProps & { label: string; helper?: string; error?: string; leadingIcon?: IconName; trailing?: ReactNode }) {
  const [focused, setFocused] = useState(false); const { colors: c, isRtl, row } = useDesignTheme(); const { translate } = usePreferences(); const fontsReady = useDesignFonts();
  const ltr = props.keyboardType === 'email-address' || props.keyboardType === 'url' || props.secureTextEntry;
  return <View style={{ gap: 8 }}>
    <AppText variant="caption">{label}</AppText>
    <View style={{ flexDirection: row, alignItems: props.multiline ? 'flex-start' : 'center', borderWidth: 2, borderColor: error ? c.danger : focused ? c.focus : c.lineStrong, backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 14 }}>
      {leadingIcon && <Ionicons name={leadingIcon} size={20} color={error ? c.danger : c.textSecondary} style={{ marginTop: props.multiline ? 16 : 0 }} />}
      <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? translate(label)} accessibilityHint={error ? translate(error) : helper ? translate(helper) : props.accessibilityHint}
        placeholder={props.placeholder ? translate(props.placeholder) : undefined} placeholderTextColor={c.textTertiary}
        onFocus={event => { setFocused(true); props.onFocus?.(event); }} onBlur={event => { setFocused(false); props.onBlur?.(event); }}
        style={[{ flex: 1, minWidth: 0, minHeight: props.multiline ? 120 : 52, color: c.text, fontSize: 16, paddingVertical: 12, paddingHorizontal: 8, textAlignVertical: props.multiline ? 'top' : 'center', textAlign: ltr ? 'left' : isRtl ? 'right' : 'left', writingDirection: ltr ? 'ltr' : isRtl ? 'rtl' : 'ltr', fontFamily: fontsReady ? (isRtl && !ltr ? ArabicFont.regular : Font.regular) : undefined }, style]} />
      {trailing}
    </View>
    {(helper || error) && <AppText variant="caption" accessibilityLiveRegion={error ? 'polite' : 'none'} style={{ color: error ? c.danger : c.textSecondary }}>{error ?? helper}</AppText>}
  </View>;
}
export function Chip({ label, selected = false, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const { colors: c, row } = useDesignTheme(); const { translate } = usePreferences();
  const content = <>{icon && <Ionicons name={icon} size={16} color={selected ? c.onPrimary : c.textSecondary} />}<AppText variant="caption" style={{ color: selected ? c.onPrimary : c.textSecondary }}>{label}</AppText></>;
  const style: ViewStyle = { flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: onPress ? 48 : 32, paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1, borderColor: selected ? c.primary : c.lineStrong, backgroundColor: selected ? c.primary : c.surface };
  return onPress ? <PressFeedback accessibilityRole="checkbox" accessibilityLabel={translate(label)} accessibilityState={{ checked: selected }} onPress={onPress} style={style}>{content}</PressFeedback> : <View style={style}>{content}</View>;
}
export function ListRow({ title, description, icon, value, onPress, last = false }: { title: string; description?: string; icon: IconName; value?: string; onPress: () => void; last?: boolean }) {
  const { colors: c, row, isRtl } = useDesignTheme(); const { translate } = usePreferences();
  return <PressFeedback accessibilityRole="button" accessibilityLabel={translate(title)} onPress={onPress} style={{ flexDirection: row, alignItems: 'center', gap: 14, minHeight: 80, paddingVertical: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} color={c.accentText} size={21} /></View>
    <View style={{ flex: 1, gap: 4 }}><AppText variant="bodyStrong">{title}</AppText>{description && <AppText variant="caption" tone="secondary">{description}</AppText>}</View>
    {value && <AppText variant="caption" tone="secondary" style={{ maxWidth: '26%' }}>{value}</AppText>}
    <Ionicons name={isRtl ? 'chevron-back' : 'chevron-forward'} color={c.textSecondary} size={18} />
  </PressFeedback>;
}
export function Header({ title, eyebrow, onBack, action }: { title: string; eyebrow?: string; onBack?: () => void; action?: ReactNode }) {
  const { colors: c, row, isRtl } = useDesignTheme();
  return <View style={{ flexDirection: row, alignItems: 'center', gap: 16, paddingVertical: 24, borderBottomWidth: 1, borderBottomColor: c.line }}>
    {onBack && <IconButton icon={isRtl ? 'arrow-forward' : 'arrow-back'} label={isRtl ? 'رجوع' : 'Back'} onPress={onBack} />}
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>{eyebrow && <AppText variant="eyebrow" tone="accent">{eyebrow}</AppText>}<AppText variant="h2" accessibilityRole="header">{title}</AppText></View>{action}
  </View>;
}
export function Empty({ title, description, icon = 'leaf-outline', action }: { title: string; description: string; icon?: IconName; action?: { label: string; onPress: () => void } }) {
  const { colors: c } = useDesignTheme();
  return <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20, gap: 16 }}>
    <View accessible={false} style={{ width: 100, height: 112, borderTopLeftRadius: 50, borderTopRightRadius: 50, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft, borderWidth: 1, borderColor: c.line }}><Ionicons name={icon} size={36} color={c.accentText} /></View>
    <AppText variant="h3" style={{ textAlign: 'center' }}>{title}</AppText><AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 360 }}>{description}</AppText>
    {action && <AppButton label={action.label} onPress={action.onPress} variant="secondary" />}
  </View>;
}
export function InlineLoading({ label }: { label: string }) { const { colors: c, row } = useDesignTheme(); return <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}><ActivityIndicator color={c.accentText} /><AppText variant="caption" tone="secondary">{label}</AppText></View>; }
```


### `src/components/PlatformUi.tsx`

```tsx
import type { TextStyle } from 'react-native';
import { Input, Chip, ListRow, Empty, Header } from '@/design/Primitives';
export const ScreenHeader = Header;
export const OptionChip = Chip;
export function PlatformField(props: React.ComponentProps<typeof Input> & { style?: TextStyle }) { return <Input {...props} />; }
export function NavigationRow({ subtitle, ...props }: Omit<React.ComponentProps<typeof ListRow>, 'description'> & { subtitle?: string }) { return <ListRow {...props} description={subtitle} last />; }
export const EmptyState = Empty;
```


### `src/design/Navigation.tsx`

```tsx
import { useEffect, useState } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Motion } from '@/constants/theme';
import { AppText } from '@/components/Typography';
import { PressFeedback, useQuietMotion } from './Motion';
import { useDesignTheme } from './useDesignTheme';
export function GlassSurface({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { colors: c, dark } = useDesignTheme();
  // Android's experimental blur is deliberately not enabled; the opaque surface is equally legible.
  return <View style={[{ overflow: 'hidden', backgroundColor: c.surface }, style]}>
    {Platform.OS !== 'android' && <BlurView intensity={32} tint={dark ? 'dark' : 'light'} pointerEvents="none" style={{ position: 'absolute', inset: 0 }} />}
    <View style={{ backgroundColor: Platform.OS === 'android' ? c.surface : c.glass }}>{children}</View>
  </View>;
}
/** One persistent highlight moves between selections; no experimental cross-screen transition API. */
export function SegmentedControl({ options, value, onChange, label }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void; label: string }) {
  const { colors: c, row, isRtl } = useDesignTheme(); const quiet = useQuietMotion(); const [width, setWidth] = useState(0); const x = useSharedValue(0);
  const index = Math.max(0, options.findIndex(option => option.value === value)); const cell = Math.max(0, width - 8) / Math.max(1, options.length);
  useEffect(() => { const position = (isRtl ? options.length - 1 - index : index) * cell; x.value = quiet ? position : withSpring(position, Motion.spring); }, [index, cell, isRtl, options.length, quiet, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <View accessibilityLabel={label} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ flexDirection: row, padding: 4, backgroundColor: c.surfaceMuted, borderRadius: 18 }}>
    {!!width && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: cell, backgroundColor: c.surfaceElevated, borderRadius: 14, borderWidth: 1, borderColor: c.line }, indicator]} />}
    {options.map(option => <PressFeedback key={option.value} accessibilityRole="tab" accessibilityLabel={option.label} accessibilityState={{ selected: value === option.value }} onPress={() => onChange(option.value)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 8 }}><AppText variant="caption" style={{ textAlign: 'center', color: value === option.value ? c.accentText : c.textSecondary }}>{option.label}</AppText></PressFeedback>)}
  </View>;
}
```


### `src/components/WorkspaceNavigation.tsx`

```tsx
import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { type IconName } from '@/components/Buttons';
import { Motion } from '@/constants/theme';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useDesignTheme } from '@/design/useDesignTheme';
import { GlassSurface } from '@/design/Navigation';
import { PressFeedback, useQuietMotion } from '@/design/Motion';
const icons: Record<string, IconName> = { marketplace: 'storefront-outline', home: 'grid-outline', discover: 'compass-outline', matches: 'git-compare-outline', messages: 'chatbubble-ellipses-outline', profile: 'person-circle-outline' };
export function WorkspaceNavigation({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const { width, fontScale } = useWindowDimensions(); const desktop = Platform.OS === 'web' && width >= 1100;
  const { colors: c, row, isRtl } = useDesignTheme(); const { t } = usePreferences(); const quiet = useQuietMotion();
  const router = useRouter(); const { profile, user } = useAuth(); const [barWidth, setBarWidth] = useState(0); const highlight = useSharedValue(0);
  const itemWidth = (barWidth - 8) / state.routes.length;
  useEffect(() => { const target = (isRtl ? state.routes.length - 1 - state.index : state.index) * itemWidth; highlight.value = quiet ? target : withSpring(target, Motion.spring); }, [state.index, state.routes.length, itemWidth, isRtl, quiet, highlight]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: highlight.value }] }));
  const items = state.routes.map((route, index) => {
    const focused = state.index === index; const label = descriptors[route.key].options.title ?? route.name;
    return <PressFeedback key={route.key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: focused }}
      onPress={() => { const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params); }}
      onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
      style={{ flex: desktop ? 0 : 1, minWidth: 0, minHeight: desktop ? 56 : 64, flexDirection: desktop ? row : 'column', alignItems: 'center', justifyContent: desktop ? 'flex-start' : 'center', paddingHorizontal: desktop ? 16 : 0, gap: desktop ? 12 : 4, borderRadius: 16, backgroundColor: desktop && focused ? c.primarySoft : 'transparent' }}>
      <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={22} color={focused ? c.accentText : c.textSecondary} />
      <AppText variant={desktop ? 'bodyStrong' : 'caption'} style={{ color: focused ? c.accentText : c.textSecondary, fontSize: desktop ? 14 : 10, lineHeight: desktop ? 22 : 16, textAlign: desktop ? undefined : 'center', flexShrink: 1 }} numberOfLines={fontScale > 1.2 ? 2 : 1}>{label}</AppText>
    </PressFeedback>;
  });
  if (desktop) return <View style={{ width: 248, padding: 20, backgroundColor: c.surface, borderEndWidth: 1, borderColor: c.line, gap: 8 }}><View style={{ padding: 8, paddingVertical: 24, gap: 24 }}><BrandMark /><AppText variant="eyebrow" tone="secondary">{isRtl ? 'مساحتك للخطوة القادمة' : 'YOUR NEXT CHAPTER'}</AppText></View>{items}<View style={{ marginTop: 'auto', gap: 12, paddingTop: 24 }}><PressFeedback accessibilityRole="button" onPress={() => router.push('/assistant')} style={{ minHeight: 104, borderRadius: 24, backgroundColor: c.primarySoft, padding: 20, gap: 8 }}><Ionicons name="navigate-outline" size={24} color={c.accentText} /><AppText variant="bodyStrong">{t('careerConcierge')}</AppText></PressFeedback><PressFeedback accessibilityRole="button" onPress={() => router.push('/settings')} style={{ minHeight: 56, flexDirection: row, gap: 12, alignItems: 'center', padding: 12 }}><Ionicons name="settings-outline" size={21} color={c.textSecondary} /><AppText>{t('settings')}</AppText></PressFeedback><View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 20, gap: 4 }}><AppText variant="bodyStrong" numberOfLines={1}>{profile?.full_name || 'BMOX'}</AppText><AppText variant="caption" tone="secondary" numberOfLines={1}>{user?.email}</AppText></View></View></View>;
  return <GlassSurface style={{ borderTopWidth: 1, borderColor: c.line }}><View style={{ paddingBottom: Math.max(insets.bottom, 8), paddingTop: 8, paddingHorizontal: 8 }}><View onLayout={event => setBarWidth(event.nativeEvent.layout.width)} style={{ flexDirection: row, padding: 4 }}>
    {barWidth > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: itemWidth, borderRadius: 16, backgroundColor: c.primarySoft }, animated]} />}{items}
  </View></View></GlassSurface>;
}
```


### `src/design/Overlays.tsx`

```tsx
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from '@/components/Typography';
import { IconButton } from '@/components/Buttons';
import { Motion, elevation, LtrLayout } from '@/constants/theme';
import { useDesignTheme } from './useDesignTheme';
import { Entrance, useQuietMotion } from './Motion';

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { colors: c, dark, isRtl, row } = useDesignTheme(); const insets = useSafeAreaInsets(); const quiet = useQuietMotion();
  const [present, setPresent] = useState(open); const offset = useSharedValue(800); const opacity = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(offset); cancelAnimation(opacity);
    if (open) { setPresent(true); offset.value = quiet ? 0 : withSpring(0, Motion.spring); opacity.value = withTiming(1, { duration: quiet ? 0 : 180 }); }
    else { opacity.value = withTiming(0, { duration: quiet ? 0 : 180 }); offset.value = withTiming(800, { duration: quiet ? 0 : 220 }, finished => { if (finished) runOnJS(setPresent)(false); }); }
    return () => { cancelAnimation(offset); cancelAnimation(opacity); };
  }, [open, quiet, offset, opacity]);
  const close = useCallback(() => onClose(), [onClose]);
  const gesture = Gesture.Pan().onUpdate(event => { offset.value = Math.max(0, event.translationY); }).onEnd(event => { if (event.translationY > 110 || event.velocityY > 750) runOnJS(close)(); else offset.value = withSpring(0, Motion.spring); });
  const animatedSheet = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const animatedScrim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Modal visible={present} transparent animationType="none" onRequestClose={close} statusBarTranslucent accessibilityViewIsModal>
    <View style={{ flex: 1, justifyContent: 'flex-end', ...LtrLayout }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: c.scrim }, animatedScrim]}><Pressable accessible={false} onPress={close} style={{ flex: 1 }} /></Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ maxHeight: '90%' }}>
        <Animated.View style={[{ backgroundColor: c.surfaceElevated, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingBottom: Math.max(insets.bottom, 20), width: '100%', maxWidth: 640, alignSelf: 'center', borderWidth: 1, borderColor: c.line, overflow: 'hidden', ...elevation(dark, 'floating') }, animatedSheet]}>
          <GestureDetector gesture={gesture}><View accessible={false} style={{ height: 28, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 40, height: 4, backgroundColor: c.lineStrong, borderRadius: 2 }} /></View></GestureDetector>
          <View style={{ paddingHorizontal: 24, paddingBottom: 16, flexDirection: row, alignItems: 'center', gap: 12 }}><AppText variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</AppText><IconButton icon="close" label={isRtl ? 'إغلاق' : 'Close'} onPress={close} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 16 }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  </Modal>;
}
type Toast = { id: number; message: string; kind: 'success' | 'error' | 'info'; duration: number };
type ToastApi = { show: (message: string, kind?: Toast['kind'], duration?: number) => void };
const ToastContext = createContext<ToastApi | null>(null);
export function ToastProvider({ children }: PropsWithChildren) {
  const [toasts, setToasts] = useState<Toast[]>([]); const next = useRef(0); const insets = useSafeAreaInsets();
  const show = useCallback((message: string, kind: Toast['kind'] = 'info', duration = kind === 'error' ? 0 : 8000) => {
    setToasts(current => [...current.slice(-2), { id: ++next.current, message, kind, duration }]);
    AccessibilityInfo.announceForAccessibility(message);
  }, []);
  const dismiss = useCallback((id: number) => setToasts(items => items.filter(item => item.id !== id)), []);
  return <ToastContext.Provider value={{ show }}>{children}<View pointerEvents="box-none" style={{ position: 'absolute', top: Math.max(insets.top, 16) + 12, left: 20, right: 20, alignItems: 'center', gap: 8, zIndex: 10000 }}>{toasts.map(toast => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />)}</View></ToastContext.Provider>;
}
function ToastItem({ toast, dismiss }: { toast: Toast; dismiss: (id: number) => void }) {
  const { colors: c, dark, row, isRtl } = useDesignTheme();
  useEffect(() => { if (!toast.duration) return; const timer = setTimeout(() => dismiss(toast.id), toast.duration); return () => clearTimeout(timer); }, [toast.id, toast.duration, dismiss]);
  const color = toast.kind === 'error' ? c.danger : toast.kind === 'success' ? c.success : c.accentText;
  return <Entrance style={{ width: '100%', maxWidth: 520 }}><View accessibilityLiveRegion="polite" style={{ flexDirection: row, alignItems: 'center', gap: 12, backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: color, borderRadius: 20, padding: 12, ...elevation(dark, 'floating') }}><Ionicons name={toast.kind === 'error' ? 'alert-circle-outline' : toast.kind === 'success' ? 'checkmark-circle-outline' : 'information-circle-outline'} size={22} color={color} /><AppText variant="caption" style={{ flex: 1 }}>{toast.message}</AppText><IconButton icon="close" label={isRtl ? 'إخفاء التنبيه' : 'Dismiss notification'} onPress={() => dismiss(toast.id)} /></View></Entrance>;
}
export function useToast() { const toast = useContext(ToastContext); if (!toast) throw new Error('Wrap the app in ToastProvider.'); return toast; }
```


### `src/components/LoadingSkeleton.tsx`

```tsx
import { useEffect } from 'react';
import { View, type DimensionValue } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useDesignTheme } from '@/design/useDesignTheme';
import { useQuietMotion } from '@/design/Motion';
import { Card } from '@/design/Primitives';
export function Skeleton({ width = '100%', height = 16 }: { width?: DimensionValue; height?: number }) {
  const { colors: c } = useDesignTheme(); const quiet = useQuietMotion(); const opacity = useSharedValue(0.65);
  useEffect(() => { opacity.value = quiet ? 0.65 : withRepeat(withTiming(1, { duration: 850 }), -1, true); return () => cancelAnimation(opacity); }, [opacity, quiet]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View accessible={false} style={[{ width, height, borderRadius: 8, backgroundColor: c.surfaceMuted }, animated]} />;
}
export function JobListSkeleton() {
  const { row, isRtl } = useDesignTheme();
  return <View accessibilityRole="progressbar" accessibilityLabel={isRtl ? 'جارٍ تحميل الفرص' : 'Loading opportunities'} style={{ gap: 16 }}>{[0, 1, 2].map(id => <Card key={id}><View style={{ flexDirection: row, alignItems: 'center', gap: 12 }}><Skeleton width={48} height={48} /><View style={{ flex: 1, gap: 8 }}><Skeleton width="65%" /><Skeleton width="40%" height={12} /></View></View><Skeleton height={24} width="90%" /><Skeleton width="60%" /><View style={{ flexDirection: row, gap: 8 }}><Skeleton width={72} height={28} /><Skeleton width={92} height={28} /></View></Card>)}</View>;
}
```


### `src/design/HorizonArt.tsx`

```tsx
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from '@/components/Typography';
import { useDesignTheme } from './useDesignTheme';
/** Decorative geometry, not fake product data. The open frame is BMOX's new visual signature. */
export function HorizonArt({ compact = false, chapter = 0 }: { compact?: boolean; chapter?: number }) {
  const { isRtl } = useDesignTheme();
  const labels = isRtl ? ['أعمال تستحق أن تُرى', 'مساحة لفرصتك القادمة', 'مشروعك يبدأ حكاية'] : ['Work worth seeing.', 'Room for your next move.', 'An idea. A new beginning.'];
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ height: compact ? 270 : 440, borderRadius: 32, overflow: 'hidden', backgroundColor: '#DFE3CB' }}>
    <LinearGradient colors={['#ECEBD8', '#CCD4B2', '#ACBC8F']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
    <View style={{ position: 'absolute', left: '18%', right: '18%', top: '12%', bottom: '-15%', borderTopLeftRadius: 180, borderTopRightRadius: 180, backgroundColor: '#405838', borderWidth: 1, borderColor: '#728660', overflow: 'hidden' }}>
      <LinearGradient colors={['#132912', '#506441', '#8D9E68']} style={{ position: 'absolute', inset: 0 }} />
      <View style={{ position: 'absolute', width: '200%', height: '58%', borderRadius: 200, backgroundColor: '#C6AE92', bottom: '-5%', left: '-70%', transform: [{ rotate: '-18deg' }] }} />
      <View style={{ position: 'absolute', width: '180%', height: '42%', borderRadius: 160, backgroundColor: '#E9DDD0', bottom: '-2%', left: '5%', transform: [{ rotate: '12deg' }] }} />
      <View style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: '#DDEAAD', top: '21%', right: '20%' }} />
    </View>
    <View style={{ position: 'absolute', left: '12%', right: '12%', top: '7%', bottom: '-20%', borderTopLeftRadius: 190, borderTopRightRadius: 190, borderWidth: 1, borderColor: '#F3F3E1' }} />
    <View style={{ position: 'absolute', top: 24, left: 24, right: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><AppText variant="eyebrow" style={{ color: '#25341F', writingDirection: 'ltr' }}>BMOX / OPEN HORIZON</AppText><Ionicons name="arrow-up-outline" size={24} color="#25341F" /></View>
    <View style={{ position: 'absolute', bottom: 22, left: 20, right: 20, borderRadius: 18, backgroundColor: '#FFFDF7', paddingVertical: 16, paddingHorizontal: 20, flexDirection: isRtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 14 }}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#F4E4DC', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={chapter === 0 ? 'layers-outline' : chapter === 1 ? 'compass-outline' : 'storefront-outline'} size={22} color="#884B3D" /></View><AppText variant="bodyStrong" style={{ color: '#25341F', flex: 1 }}>{labels[chapter]}</AppText></View>
  </View>;
}
```


## d. شاشة الترحيب / Onboarding

شرائح تعريفية بثلاث مهام: أعمالك، فرصك، ومشاريعك. السحب اختياري؛ أزرار التبويبات تصل إلى المحتوى نفسه. التسجيل كباحث عن عمل أو شركة وتوجيه الحساب الموجود يحتفظان بالمسارات السابقة. جميع التخصصات متاحة في نافذة سفلية بدل ازدحام مقدمة الهاتف.


### `src/app/index.tsx`

```tsx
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
    <ScrollView contentContainerStyle={{ paddingHorizontal: width < 380 ? 16 : 24, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <View style={{ width: '100%', maxWidth: 1160, alignSelf: 'center', gap: wide ? 56 : 32 }}>
        <View style={{ minHeight: 88, flexDirection: row, alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderColor: c.line }}><BrandMark compact={!wide} /><View style={{ flexDirection: row, alignItems: 'center', gap: 8 }}><LanguageToggle />{!session && <AppButton label={t('Sign in', 'دخول')} variant="ghost" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signin' } })} style={{ paddingHorizontal: 8 }} />}</View></View>
        <View style={{ flexDirection: wide ? row : 'column', alignItems: wide ? 'center' : 'stretch', gap: wide ? 64 : 32 }}>
          <Entrance style={{ flex: 1, minWidth: 0, gap: 24 }}>
            <View style={{ flexDirection: row, alignItems: 'center', gap: 10 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.secondary }} /><AppText variant="eyebrow" style={{ color: c.secondary }}>{t('A LITTLE SPACE. A WORLD OF POSSIBILITY.', 'مساحة صغيرة. احتمالات كبيرة.')}</AppText></View>
            <AppText variant="display" accessibilityRole="header" style={{ fontSize: wide ? 64 : width < 380 ? 36 : 42, lineHeight: wide ? 76 : 53, letterSpacing: -2.4 }}>{t('Make room\nfor what’s next.', 'مساحةٌ جديدة.\nلخطوتك القادمة.')}</AppText>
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
        <Card style={{ backgroundColor: c.primarySoft, borderColor: c.line, flexDirection: wide ? row : 'column', alignItems: wide ? 'center' : 'stretch', gap: 24 }}><View style={{ flex: 1, gap: 8 }}><AppText variant="eyebrow" tone="accent">{t('EVERY DISCIPLINE. ONE COMMUNITY.', 'كل التخصصات. مجتمع واحد.')}</AppText><AppText variant="h2">{t('Your field belongs here.', 'لتخصصك مساحة هنا.')}</AppText><AppText tone="secondary">{t('Health, engineering, arts, education and everything in between.', 'الصحة والهندسة والفنون والتربية وسائر التخصصات الجامعية.')}</AppText></View><AppButton variant="outline" icon="school-outline" label={t('Explore all disciplines', 'تعرّف على كل التخصصات')} onPress={() => setFieldsOpen(true)} /></Card>
        <View style={{ flexDirection: wide ? row : 'column', gap: 16 }}>{chapters.map((item, index) => <View key={item.value} style={{ flex: 1, gap: 12, borderTopWidth: 1, borderColor: c.lineStrong, paddingTop: 20 }}><AppText variant="eyebrow" style={{ color: c.secondary }}>0{index + 1} /</AppText><AppText variant="h3">{item.title}</AppText><AppText tone="secondary">{item.body}</AppText></View>)}</View>
        <FounderServicesCard />
        <View style={{ flexDirection: row, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20, borderTopWidth: 1, borderColor: c.line, paddingTop: 24 }}><BrandMark compact /><PressFeedback accessibilityRole="button" onPress={() => setFieldsOpen(true)} style={{ minHeight: 48, justifyContent: 'center' }}><AppText variant="caption" tone="secondary">{t('Made for your next chapter.', 'من أجل فصلك القادم.')}</AppText></PressFeedback></View>
      </View>
    </ScrollView>
    <BottomSheet open={fieldsOpen} onClose={() => setFieldsOpen(false)} title={t('Your field belongs here.', 'لتخصصك مساحة هنا.')}><AppText tone="secondary">{t('For students and graduates across Jordan. Opportunities appear as employers publish them.', 'لطلاب الأردن وخريجيه. تظهر الفرص عندما تنشرها الجهات المعلنة.')}</AppText><View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>{fieldChips}</View><AppButton label={t('Done', 'تم')} onPress={() => setFieldsOpen(false)} /></BottomSheet>
  </SafeAreaView>;
}
```


## e. الرئيسية

الاسم وجاهزية الملف وأعداد المهارات والمشاريع والفرص تُقرأ من المصادر السابقة نفسها. حالات التحميل والخطأ والفراغ منفصلة. تبقى الطلبات، التقويم، التحديات، السوق، مساحة الاستعداد، المجتمع، الرسائل، إعلانات الإدارة وخدمات المؤسس متاحة. لم تُزرع بيانات وهمية في التطبيق.


### `src/components/WorkspaceLaunch.tsx`

```tsx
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
```


### `src/app/(tabs)/home.tsx`

```tsx
import { WorkspaceLaunch } from '@/components/WorkspaceLaunch';
import { FounderServicesCard } from '@/components/FounderServices';
import { SiteContent } from '@/components/SiteContent';
import { AdminEntry } from '@/components/AdminEntry';
import { NextMove } from '@/components/NextMove';
import { AppButton, IconButton, type IconName } from '@/components/Buttons';
import { BrandMark } from '@/components/BrandMark';
import { Notice } from '@/components/Experience';
import { JobCard } from '@/components/JobCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { JobListSkeleton } from '@/components/LoadingSkeleton';
import { AppText } from '@/components/Typography';
import { getMyCandidateSkillSlugs } from '@/lib/candidateProfile';
import { EMPTY_CAREER_PREFERENCES, getCareerPreferences, loadDatabaseJobs, rankJobsForPreferences } from '@/lib/careerPlatform';
import { errorMessage } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useDesignTheme } from '@/design/useDesignTheme';
import { Entrance, PressFeedback } from '@/design/Motion';
import { Card, Empty } from '@/design/Primitives';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter(); const { width } = useWindowDimensions(); const wide = width >= 1050;
  const { colors: c, isRtl, language, row } = useDesignTheme(); const { candidateProfile, profile, user } = useAuth();
  const t = (en: string, ar: string) => isRtl ? ar : en;
  const [skillCount, setSkillCount] = useState<number | null>(null); const [projectCount, setProjectCount] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<Job[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const reload = useRef<() => void>(() => undefined);
  useFocusEffect(useCallback(() => {
    if (!user?.id) return;
    let active = true; let running = false;
    const load = async () => {
      if (running) return; running = true; setLoading(true);
      const preferences = getCareerPreferences().catch(() => EMPTY_CAREER_PREFERENCES);
      const jobs = loadDatabaseJobs();
      const counts = Promise.allSettled([
        getMyCandidateSkillSlugs(),
        supabase.from('projects').select('id', { count: 'exact', head: true }).eq('owner_id', user.id),
      ]).then(([skills, projects]) => {
        if (!active) return;
        if (skills.status === 'fulfilled') setSkillCount(skills.value.length);
        if (projects.status === 'fulfilled' && !projects.value.error) setProjectCount(projects.value.count ?? 0);
      });
      try { const [allJobs, prefs] = await Promise.all([jobs, preferences]); if (active) { setRecommendations(rankJobsForPreferences(allJobs, prefs).slice(0, 4)); setError(null); } }
      catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
      await counts;
    };
    reload.current = () => void load(); void load();
    return () => { active = false; reload.current = () => undefined; };
  }, [user?.id]));
  const completion = Math.min(100, Math.max(0, Number(candidateProfile?.profile_completion ?? 0)));
  const firstName = profile?.full_name?.split(/\s+/)[0] || (language === 'ar' ? 'صديقنا' : 'there');
  const shortcuts: { icon: IconName; title: string; text: string; href: Href }[] = [
    { icon: 'compass-outline', title: t('Opportunities', 'الفرص'), text: t('Find your direction', 'اكتشف وجهتك'), href: '/(tabs)/discover' },
    { icon: 'layers-outline', title: t('Your work', 'أعمالك'), text: t('Show what you do', 'أبرز ما تنجزه'), href: '/profile/projects' },
    { icon: 'people-outline', title: t('Your people', 'مجتمعك'), text: t('Make a connection', 'ابدأ علاقة مهنية'), href: '/network' },
    { icon: 'chatbubble-ellipses-outline', title: t('Conversations', 'المحادثات'), text: t('Keep in touch', 'ابقَ على تواصل'), href: '/(tabs)/messages' },
  ];
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }} edges={['top']}><ScrollView contentContainerStyle={{ paddingHorizontal: width < 380 ? 16 : 24, paddingBottom: 40 }}><View style={{ width: '100%', maxWidth: 1160, alignSelf: 'center', gap: 24 }}>
    <View style={{ flexDirection: row, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, gap: 8, flexWrap: 'wrap' }}><BrandMark compact /><View style={{ flexDirection: row, gap: 6, alignItems: 'center' }}><LanguageToggle /><IconButton icon="notifications-outline" label={t('Notifications', 'التنبيهات')} onPress={() => router.push('/notifications')} /><IconButton icon="settings-outline" label={t('Settings', 'الإعدادات')} onPress={() => router.push('/settings')} /></View></View>
    <Entrance><WorkspaceLaunch name={firstName} completion={completion} /></Entrance>
    <Entrance delay={60} style={{ flexDirection: row, gap: 8, paddingVertical: 20, borderBottomWidth: 1, borderTopWidth: 1, borderColor: c.line }}>{[{ label: t('Projects', 'المشاريع'), value: projectCount }, { label: t('Skills', 'المهارات'), value: skillCount }, { label: t('Profile', 'الملف'), value: `${completion}%` }].map(metric => <View key={metric.label} style={{ flex: 1, gap: 4, paddingHorizontal: 8 }}><AppText variant="h2">{metric.value ?? '—'}</AppText><AppText variant="caption" tone="secondary">{metric.label}</AppText></View>)}</Entrance>
    <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 12 }}>{shortcuts.map(shortcut => <PressFeedback key={shortcut.title} accessibilityRole="button" accessibilityLabel={shortcut.title} onPress={() => router.push(shortcut.href)} style={{ flexGrow: 1, width: wide ? '23%' : '46%', padding: 20, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 8 }}><View style={{ flexDirection: row, alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}><Ionicons name={shortcut.icon} size={24} color={c.accentText} /><Ionicons name={isRtl ? 'arrow-back' : 'arrow-forward'} size={17} color={c.textSecondary} /></View><AppText variant="bodyStrong">{shortcut.title}</AppText><AppText variant="caption" tone="secondary">{shortcut.text}</AppText></PressFeedback>)}</View>
    <Card style={{ backgroundColor: c.secondarySoft, flexDirection: wide ? row : 'column', alignItems: wide ? 'center' : 'stretch' }}><View style={{ flex: 1, gap: 8 }}><AppText variant="eyebrow" style={{ color: c.secondary }}>{t('FROM CAMPUS TO POSSIBILITY', 'من الجامعة إلى آفاق أوسع')}</AppText><AppText variant="h2">{t('Student work. Real potential.', 'مشاريع طلابية. إمكانات حقيقية.')}</AppText><AppText tone="secondary">{t('Explore projects and the people behind them.', 'تعرّف على مشاريع الطلاب وأصحابها.')}</AppText></View><AppButton label={t('Explore the marketplace', 'تصفّح سوق المشاريع')} icon="storefront-outline" variant="outline" onPress={() => router.push('/marketplace')} /></Card>
    <NextMove /><SiteContent /><AdminEntry />
    <View style={{ flexDirection: row, alignItems: 'center', gap: 12, marginTop: 8 }}><View style={{ flex: 1, gap: 4 }}><AppText variant="eyebrow" tone="accent">{t('THE OPPORTUNITY BOARD', 'لوحة الفرص')}</AppText><AppText variant="h2">{t('Worth a closer look.', 'قد تكون خطوتك القادمة.')}</AppText></View><AppButton variant="ghost" label={t('View all', 'عرض الكل')} onPress={() => router.push('/(tabs)/discover')} style={{ paddingHorizontal: 8 }} /></View>
    {error ? <Notice message={error} onRetry={() => reload.current()} busy={loading} /> : null}
    {loading && !recommendations.length ? <JobListSkeleton /> : <View style={{ flexDirection: wide ? row : 'column', flexWrap: 'wrap', gap: 16 }}>{recommendations.map(job => <View key={job.id} style={wide ? { width: '48%', flexGrow: 1 } : undefined}><JobCard job={job} /></View>)}</View>}
    {!loading && !error && !recommendations.length ? <Card><Empty icon="compass-outline" title={t('Your next opportunity has room here.', 'هنا مساحة لفرصتك القادمة.')} description={t('New roles appear when employers publish them. Use this moment to complete your profile.', 'ستظهر الفرص عند نشرها. استثمر هذا الوقت في إكمال ملفك المهني.')} action={{ label: t('Complete my profile', 'أكمل ملفي'), onPress: () => router.push('/(tabs)/profile') }} /></Card> : null}
    <FounderServicesCard />
    <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 24, flexDirection: row, justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}><AppText variant="caption" tone="secondary">BMOX</AppText><AppText variant="caption" tone="secondary">{t('Built in Jordan. Made for your next chapter.', 'بُني في الأردن. من أجل فصلك القادم.')}</AppText></View>
  </View></ScrollView></SafeAreaView>;
}
```


## f. التثبيت والدمج

### المسار الموصى به لنسختك الحالية (BMOX 15)

نزّل `BMOX_16_Open_Horizon.patch` إلى Downloads. الأمر التالي يراجع التوافق قبل تغيير الملفات:

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_16_Open_Horizon.patch &&
git apply ../BMOX_16_Open_Horizon.patch &&
npm ci &&
npm run check &&
npm run test:design &&
npm run test:admin &&
npm run test:market &&
npm run test:career &&
npm run test:studio
```

إن فشل `git apply --check` توقّف عند رسالة التعارض؛ لا تستخدم `--reject` ولا تطبّق ملفات جزئية. هذا التحديث مبني على المصدر المرفوع ثم ترقيات 13 إلى 15 التي سبق تسليمها. لا تستبدل تعديلات أحدث غير موجودة في تلك النسخة.

للمعاينة المحلية مع إعدادات Supabase الموجودة عندك:

```bash
cd ~/Downloads/bmox && npx expo start --web --clear
```

لا توجد migrations لهذا التحديث. لا حاجة إلى `supabase db push`.

### التثبيت اليدوي للتبعيات فقط

الأوامر التالية بديل عن اعتماد package.json وpackage-lock.json من الـPatch؛ Expo يختار النسخ الموافقة لـSDK 54:

```bash
npx expo install expo-blur expo-linear-gradient expo-font expo-haptics react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
npm install @expo-google-fonts/manrope@0.4.2 @expo-google-fonts/ibm-plex-sans-arabic@0.4.2
```

في SDK 54 يضبط `babel-preset-expo` إضافة Reanimated؛ لا تضف إضافة Babel قديمة أو ثانية. إذا استخدمت development build أصليًا فأعد بناءه بعد إضافة native module. تثبيت الحزمة لا يغيّر النسخة المنشورة على الرابط.

### تركيب المزوّدات

الـPatch يضبط الجذر كاملًا: GestureHandlerRootView ← PreferencesProvider ← DesignFonts ← ToastProvider ← مزوّدو التطبيق الحاليون. Safe areas من Expo Router. يتم تثبيت اتجاه التخطيط داخليًا لمنع انعكاس RTL مرتين، بينما اتجاه النصوص والصفوف يتبع اللغة. راجع الجذر الكامل أدناه؛ تبقى Stack.Protected وشروط الصلاحيات كما هي.


### `src/app/_layout.tsx`

```tsx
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
  const { colors: Colors, isRtl, dark } = useDesignTheme();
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
          animation: quiet ? 'none' : isRtl ? 'slide_from_left' : 'slide_from_right',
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
          <SavedJobsProvider>
          <ProductionErrorBoundary>
            <AppNavigator />
          </ProductionErrorBoundary>
          </SavedJobsProvider>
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
```


### بعد المراجعة على الهاتف، النشر على نفس الرابط

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

نفّذ بناء الإنتاج في مجلدك الذي يحتوي إعدادات Supabase الصحيحة. الحزمة لا تحتوي مفاتيح، env، node_modules، أو dist. أمر export قبل deploy ضروري حتى لا تنشر تصديرًا قديمًا. لم أنشر هذا التحديث تلقائيًا.

### التحقق المنجز وحدوده

- فحص TypeScript وESLint؛ اختبار تباين الرموز وإتاحة الأزرار أثناء التحميل واتجاه البريد وتنبيه الخطأ.
- اختبارات الإدارة، إلغاء الصلاحية وتبديل الحساب، التوجيه عند الخروج، السوق، الملف المهني والاستعداد. تعديل mocks الاختبارات اقتصر على ربط hooks التصميم؛ Assertions الحماية بقيت كما هي.
- بناء Expo web ثابت. لأن نسخة المصدر لا تضم أسرار البيئة، استُخدم عنوان `design-preview.invalid` ومعرّف تجريبي للبناء المحلي فقط؛ هذه القيم ليست في الكود المسلّم ولا في ملف إعدادات. لا تستعمل التصدير المحلي التجريبي للنشر.
- المعاينة HTML ناتجة من المكوّنات الفعلية عبر React Native Web server rendering؛ بلا اتصال بالخادم أو تفاعل. الاسم ونسبة 80% بيانات عرض فقط، ولا تضاف إلى التطبيق.
- تعذّر الوصول إلى localhost من متصفح جلسة العمل؛ لذلك لم أدّعِ اختبار الواجهة الجديدة في متصفح حي. يلزم فحص هاتف فعلي قبل النشر: 320/390/430dp، العربية والإنجليزية، الداكن والفاتح، تكبير الخط، لوحة المفاتيح، VoiceOver/TalkBack، تقليل الحركة، والسحب والإغلاق.
- لا يوجد ضمان بأن التطبيق أصبح بلا أخطاء أو أنه يحقق 60fps على كل جهاز. اختبارات المجال ليست دليلًا على اتصال الإنتاج أو وصول رسائل حقيقية.

### Microcopy المعتمد

| العربية | English |
|---|---|
| ابدأ خطوتك القادمة | Start my next chapter |
| لتخصصك مساحة هنا. | Your field belongs here. |
| هنا مساحة لفرصتك القادمة. | Your next opportunity has room here. |
| تعذّر فتح هذه الشاشة. أعد المحاولة للمتابعة. | This screen could not open. Try again to continue. |
| جارٍ تحميل الفرص | Loading opportunities |
| إخفاء التنبيه | Dismiss notification |

### مراجع التوافق

- https://docs.expo.dev/versions/v54.0.0/
- https://docs.expo.dev/versions/v54.0.0/sdk/reanimated/
- https://docs.expo.dev/versions/v54.0.0/sdk/blur-view/
- https://docs.expo.dev/versions/v54.0.0/sdk/haptics/
- https://docs.expo.dev/versions/v54.0.0/sdk/linear-gradient/
- https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/

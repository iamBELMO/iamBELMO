import '@/lib/installStorage';
import { Appearance, Platform, type TextStyle, type ViewStyle } from 'react-native';

/** BMOX 17 · The Living Gallery / معرض الأعمال. All measurements are density-independent. */
export type ThemeMode = 'system' | 'light' | 'dark';
export type ContentLanguage = 'en' | 'ar';
export const THEME_STORAGE_KEY = 'bmox:theme-mode';
export const LANGUAGE_STORAGE_KEY = 'bmox:content-language';

export const LightColors = {
  primary: '#C63D19', onPrimary: '#FFFFFF', primarySoft: '#F4E6DF',
  secondary: '#62665F', secondarySoft: '#EEEDE7', accent: '#D94720', onAccent: '#000000',
  canvas: '#F7F6F2', surface: '#FFFFFF', surfaceMuted: '#EEEDE7', surfaceElevated: '#FFFFFF',
  text: '#191C1A', textSecondary: '#62665F', textTertiary: '#62665F',
  line: '#E1E3DC', lineStrong: '#80867C', focus: '#B93715',
  success: '#286044', successSoft: '#E5EFE8', warning: '#79510C', warningSoft: '#FBEDCD',
  danger: '#AD3F39', dangerSoft: '#FBE9E5', disabled: '#E1E3DC', onDisabled: '#62665F',
  ink: '#191C1A', inkSoft: '#30362F', white: '#FFFFFF',
  lime: '#191C1A', limeDeep: '#191C1A', violet: '#191C1A', violetSoft: '#EEEDE7',
  cyan: '#62665F', blueSoft: '#EEEDE7', copper: '#62665F', copperSoft: '#EEEDE7',
  accentText: '#B93715', scrim: 'rgba(20,23,21,0.48)', glass: '#FFFFFF',
} as const;
export type AppColors = { [K in keyof typeof LightColors]: string };
export const DarkColors: AppColors = {
  primary: '#FF9874', onPrimary: '#21150F', primarySoft: '#392A23',
  secondary: '#B4BDB2', secondarySoft: '#282E28', accent: '#FF9874', onAccent: '#21150F',
  canvas: '#141715', surface: '#202521', surfaceMuted: '#282E28', surfaceElevated: '#202521',
  text: '#F4F5EE', textSecondary: '#B4BDB2', textTertiary: '#B4BDB2',
  line: '#374037', lineStrong: '#7C897B', focus: '#FF9874',
  success: '#9ED5B1', successSoft: '#203B2A', warning: '#EDCB87', warningSoft: '#3D321B',
  danger: '#F3AAA2', dangerSoft: '#412B27', disabled: '#374037', onDisabled: '#B4BDB2',
  ink: '#191C1A', inkSoft: '#30362F', white: '#FFFFFF',
  lime: '#30362F', limeDeep: '#191C1A', violet: '#30362F', violetSoft: '#282E28',
  cyan: '#B4BDB2', blueSoft: '#282E28', copper: '#B4BDB2', copperSoft: '#282E28',
  accentText: '#FF9874', scrim: 'rgba(4,10,4,0.7)', glass: '#202521',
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
export const Radius = { xs: 4, sm: 8, md: 8, lg: 12, xl: 16, portal: 160, pill: 999 } as const;
export const Border = { hairline: 1, focus: 2 } as const;
export const Font = {
  regular: 'Manrope_400Regular', medium: 'Manrope_500Medium', semibold: 'Manrope_600SemiBold', bold: 'Manrope_700Bold',
} as const;
export const ArabicFont = {
  regular: 'IBMPlexSansArabic_400Regular', medium: 'IBMPlexSansArabic_500Medium', semibold: 'IBMPlexSansArabic_600SemiBold', bold: 'IBMPlexSansArabic_700Bold',
} as const;
export const TypeScale = {
  display: { fontSize: 40, lineHeight: 48, fontWeight: '600', letterSpacing: -1 },
  h1: { fontSize: 36, lineHeight: 42, fontWeight: '600', letterSpacing: -0.8 },
  h2: { fontSize: 22, lineHeight: 30, fontWeight: '600', letterSpacing: -0.5 },
  h3: { fontSize: 20, lineHeight: 28, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 26, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 26, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
  eyebrow: { fontSize: 13, lineHeight: 20, fontWeight: '500', letterSpacing: 0 },
  button: { fontSize: 15, lineHeight: 24, fontWeight: '600' },
} satisfies Record<string, TextStyle>;
export const Motion = { fast: 160, normal: 200, enter: 200, spring: { damping: 32, stiffness: 280, mass: 0.8 }, press: { damping: 20, stiffness: 420, mass: 0.5 } } as const;
export function elevation(dark = false, level: 'card' | 'floating' = 'card'): ViewStyle {
  const floating = level === 'floating';
  return Platform.select<ViewStyle>({
    ios: { shadowColor: '#152310', shadowOffset: { width: 0, height: floating ? 12 : 4 }, shadowOpacity: dark ? 0.12 : 0.04, shadowRadius: floating ? 24 : 14 },
    android: { elevation: floating ? 4 : 0 },
    default: { boxShadow: `0 ${floating ? 12 : 4}px ${floating ? 32 : 20}px rgba(15,30,10,${dark ? 0.12 : 0.04})` },
  }) ?? {};
}
export const Shadow = elevation(IsDarkTheme);
export const ContentWidth = 1280;
export const Layout = { minTouch: 48, compact: 380, tablet: 768, desktop: 1100, gutter: 20, maxWidth: 1280 } as const;

/** RN Web uses writingDirection, Yoga uses direction. Explicit layout direction prevents double RTL mirroring. */
export const LtrLayout: ViewStyle = Platform.OS === 'web' ? ({ writingDirection: 'ltr' } as ViewStyle) : { direction: 'ltr' };

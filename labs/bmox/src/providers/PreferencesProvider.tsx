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
  const [themeMode, setThemeModeState] = useState<ThemeMode>(Platform.OS === 'web' ? 'light' : InitialThemeMode);
  const [language, setLanguageState] = useState<ContentLanguage>(() => Platform.OS === 'web' ? 'ar' : getInitialLanguage());

  // Match the static HTML on the first web render, then restore device preferences.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    setThemeModeState(InitialThemeMode);
    setLanguageState(getInitialLanguage());
  }, []);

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

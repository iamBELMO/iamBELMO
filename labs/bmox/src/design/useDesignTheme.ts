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

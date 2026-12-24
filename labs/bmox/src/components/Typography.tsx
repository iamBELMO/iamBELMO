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
    isRtl && { letterSpacing: 0, lineHeight: Math.max(flattened.lineHeight ?? 0, (flattened.fontSize ?? 16) * (['display', 'h1', 'h2', 'h3'].includes(variant) ? 1.35 : 1.6)) },
    fontsReady && { fontFamily: font, fontWeight: '400' }]}>
    {Children.map(children, child => typeof child === 'string' ? translate(child) : child)}
  </Text>;
}

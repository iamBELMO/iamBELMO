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
    <View style={{ flexDirection: row, alignItems: props.multiline ? 'flex-start' : 'center', borderWidth: 1, borderColor: error ? c.danger : focused ? c.focus : c.line, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14 }}>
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
  const content = <>{icon && <Ionicons name={icon} size={16} color={selected ? c.canvas : c.textSecondary} />}<AppText variant="caption" style={{ color: selected ? c.canvas : c.textSecondary }}>{label}</AppText></>;
  const style: ViewStyle = { flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: onPress ? 48 : 32, paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1, borderColor: selected ? c.text : c.line, backgroundColor: selected ? c.text : c.surface };
  return onPress ? <PressFeedback accessibilityRole="checkbox" accessibilityLabel={translate(label)} accessibilityState={{ checked: selected }} onPress={onPress} style={style}>{content}</PressFeedback> : <View style={style}>{content}</View>;
}
export function ListRow({ title, description, icon, value, onPress, last = false }: { title: string; description?: string; icon: IconName; value?: string; onPress: () => void; last?: boolean }) {
  const { colors: c, row, isRtl } = useDesignTheme(); const { translate } = usePreferences();
  return <PressFeedback accessibilityRole="button" accessibilityLabel={translate(title)} onPress={onPress} style={{ flexDirection: row, alignItems: 'center', gap: 14, minHeight: 80, paddingVertical: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <View style={{ width: 44, height: 44, borderRadius: 0, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} color={c.textSecondary} size={21} /></View>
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
    <View accessible={false} style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderColor: c.line }}><Ionicons name={icon} size={32} color={c.textSecondary} /></View>
    <AppText variant="h3" style={{ textAlign: 'center' }}>{title}</AppText><AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 360 }}>{description}</AppText>
    {action && <AppButton label={action.label} onPress={action.onPress} variant="secondary" />}
  </View>;
}
export function InlineLoading({ label }: { label: string }) { const { colors: c, row } = useDesignTheme(); return <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}><ActivityIndicator color={c.accentText} /><AppText variant="caption" tone="secondary">{label}</AppText></View>; }

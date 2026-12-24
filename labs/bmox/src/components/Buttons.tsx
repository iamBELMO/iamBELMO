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
  const color = disabled ? c.onDisabled : variant === 'dark' || inverse ? c.white : solid ? c.onPrimary : c.text;
  return <PressFeedback aria-busy={!!loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? translate(label)} accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }} disabled={disabled || loading} onPress={onPress}
    style={[{ minHeight: 52, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor, borderWidth: 1, borderColor: variant === 'outline' ? c.lineStrong : inverse ? '#A9B99D' : 'transparent' }, style]}>
    <View style={{ flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Ionicons name={icon} size={20} color={color} /> : null}
      <AppText variant="button" style={{ color, textAlign: 'center', flexShrink: 1 }}>{label}</AppText>
    </View>
  </PressFeedback>;
}
export function IconButton({ icon, onPress, inverse = false, label, selected = false }: { icon: IconName; onPress: () => void; inverse?: boolean; label: string; selected?: boolean }) {
  const { colors: c } = useDesignTheme(); const { translate } = usePreferences();
  return <PressFeedback accessibilityRole="button" accessibilityLabel={translate(label)} accessibilityState={{ selected }} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', backgroundColor: 'transparent' }}>
    <Ionicons name={icon} size={24} color={inverse ? c.white : selected ? c.accent : c.text} />
  </PressFeedback>;
}

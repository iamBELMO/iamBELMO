import { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Motion } from '@/constants/theme';
import { AppText } from '@/components/Typography';
import { PressFeedback, useQuietMotion } from './Motion';
import { useDesignTheme } from './useDesignTheme';
export function GlassSurface({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { colors: c } = useDesignTheme();
  return <View style={[{ backgroundColor: c.surface }, style]}>{children}</View>;
}
/** One persistent highlight moves between selections; no experimental cross-screen transition API. */
export function SegmentedControl({ options, value, onChange, label }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void; label: string }) {
  const { colors: c, row, isRtl } = useDesignTheme(); const quiet = useQuietMotion(); const [width, setWidth] = useState(0); const x = useSharedValue(0);
  const index = Math.max(0, options.findIndex(option => option.value === value)); const cell = Math.max(0, width - 8) / Math.max(1, options.length);
  useEffect(() => { const position = (isRtl ? options.length - 1 - index : index) * cell; x.value = quiet ? position : withSpring(position, Motion.spring); }, [index, cell, isRtl, options.length, quiet, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <View accessibilityLabel={label} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ flexDirection: row, padding: 4, backgroundColor: c.surfaceMuted, borderRadius: 8 }}>
    {!!width && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: cell, backgroundColor: c.surfaceElevated, borderRadius: 6, borderWidth: 1, borderColor: c.line }, indicator]} />}
    {options.map(option => <PressFeedback key={option.value} accessibilityRole="tab" accessibilityLabel={option.label} accessibilityState={{ selected: value === option.value }} onPress={() => onChange(option.value)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 8 }}><AppText variant="caption" style={{ textAlign: 'center', color: value === option.value ? c.accentText : c.textSecondary }}>{option.label}</AppText></PressFeedback>)}
  </View>;
}

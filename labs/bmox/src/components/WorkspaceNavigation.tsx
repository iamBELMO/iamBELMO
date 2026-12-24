import { useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useRouter } from 'expo-router';
import { BrandMark } from '@/components/BrandMark';
import { AppText } from '@/components/Typography';
import { type IconName } from '@/components/Buttons';
import { useDesignTheme } from '@/design/useDesignTheme';
import { PressFeedback } from '@/design/Motion';
const icons: Record<string, IconName> = { marketplace: 'albums-outline', home: 'home-outline', discover: 'compass-outline', matches: 'git-compare-outline', messages: 'chatbubble-outline', profile: 'person-outline' };
export function WorkspaceNavigation({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const { width, fontScale } = useWindowDimensions(); const desktop = Platform.OS === 'web' && width >= 1100;
  const { colors: c, row, isRtl } = useDesignTheme(); const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);
  const items = state.routes.map((route, index) => {
    const focused = state.index === index; const label = descriptors[route.key].options.title ?? route.name;
    return <PressFeedback key={route.key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: focused }}
      onHoverIn={() => setHover(route.key)} onHoverOut={() => setHover(null)} onFocus={() => setHover(route.key)} onBlur={() => setHover(null)}
      onPress={() => { const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params); }}
      onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
      style={{ flex: desktop ? undefined : 1, minWidth: 44, minHeight: desktop ? 56 : 64, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 8 }}>
      {focused && <View pointerEvents="none" style={desktop ? { position: 'absolute', [isRtl ? 'right' : 'left']: 0, height: 24, width: 2, backgroundColor: c.accent } : { position: 'absolute', top: 0, width: 24, height: 2, backgroundColor: c.accent }} />}
      <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={24} color={focused ? c.accent : c.textSecondary} />
      {!desktop && <AppText style={{ color: focused ? c.accentText : c.textSecondary, fontSize: 12, lineHeight: 18, textAlign: 'center' }} numberOfLines={fontScale > 1.2 ? 2 : 1}>{label}</AppText>}
      {desktop && hover === route.key && <View pointerEvents="none" style={{ position: 'absolute', [isRtl ? 'right' : 'left']: 64, backgroundColor: c.surfaceElevated, padding: 8, borderWidth: 1, borderColor: c.line, borderRadius: 8, minWidth: 100, zIndex: 100 }}><AppText variant="caption">{label}</AppText></View>}
    </PressFeedback>;
  });
  if (desktop) return <View style={{ width: 72, paddingTop: 16, paddingBottom: 16, backgroundColor: c.canvas, borderLeftWidth: isRtl ? 1 : 0, borderRightWidth: isRtl ? 0 : 1, borderColor: c.line, gap: 8, zIndex: 10 }}><View style={{ alignItems: 'center', paddingBottom: 24 }}><BrandMark compact markOnly /></View>{items}<View style={{ marginTop: 'auto' }}><PressFeedback accessibilityRole="button" accessibilityLabel={isRtl ? 'مساعدك المهني' : 'Career assistant'} onPress={() => router.push('/assistant')} style={{ minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="navigate-outline" size={24} color={c.textSecondary} /></PressFeedback><PressFeedback accessibilityRole="button" accessibilityLabel={isRtl ? 'الإعدادات' : 'Settings'} onPress={() => router.push('/settings')} style={{ minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="settings-outline" size={24} color={c.textSecondary} /></PressFeedback></View></View>;
  return <View style={{ backgroundColor: c.canvas, borderTopWidth: 1, borderColor: c.line, paddingBottom: insets.bottom, flexDirection: row }}>{items}</View>;
}

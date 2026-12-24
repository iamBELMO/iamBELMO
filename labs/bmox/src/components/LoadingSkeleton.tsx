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

import { useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, ReduceMotion, useAnimatedStyle, useSharedValue, useReducedMotion, withTiming } from 'react-native-reanimated';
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
    onPressIn={event => { setPressed(true); if (!quiet) scale.value = withTiming(0.98, { duration: 160 }); onPressIn?.(event); }}
    onPressOut={event => { setPressed(false); scale.value = withTiming(1, { duration: quiet ? 0 : 160 }); onPressOut?.(event); }}
    onPress={event => { if (haptic && !disabled) tapFeedback(); onPress?.(event); }}
    style={[typeof style === 'function' ? style({ pressed, hovered }) : style, animated]} />;
}
export function Entrance({ children, delay = 0, style }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const quiet = useQuietMotion();
  return <Animated.View entering={quiet ? undefined : FadeIn.duration(Motion.enter).delay(Math.min(delay, 120)).reduceMotion(ReduceMotion.System)} style={style}>{children}</Animated.View>;
}

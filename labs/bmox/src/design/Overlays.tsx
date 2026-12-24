import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from '@/components/Typography';
import { IconButton } from '@/components/Buttons';
import { Motion, elevation, LtrLayout } from '@/constants/theme';
import { useDesignTheme } from './useDesignTheme';
import { Entrance, useQuietMotion } from './Motion';

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { colors: c, dark, isRtl, row } = useDesignTheme(); const insets = useSafeAreaInsets(); const quiet = useQuietMotion();
  const [present, setPresent] = useState(open); const offset = useSharedValue(800); const opacity = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(offset); cancelAnimation(opacity);
    if (open) { setPresent(true); offset.value = quiet ? 0 : withSpring(0, Motion.spring); opacity.value = withTiming(1, { duration: quiet ? 0 : 180 }); }
    else { opacity.value = withTiming(0, { duration: quiet ? 0 : 180 }); offset.value = withTiming(800, { duration: quiet ? 0 : 220 }, finished => { if (finished) runOnJS(setPresent)(false); }); }
    return () => { cancelAnimation(offset); cancelAnimation(opacity); };
  }, [open, quiet, offset, opacity]);
  const close = useCallback(() => onClose(), [onClose]);
  const gesture = Gesture.Pan().onUpdate(event => { offset.value = Math.max(0, event.translationY); }).onEnd(event => { if (event.translationY > 110 || event.velocityY > 750) runOnJS(close)(); else offset.value = withSpring(0, Motion.spring); });
  const animatedSheet = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const animatedScrim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Modal visible={present} transparent animationType="none" onRequestClose={close} statusBarTranslucent accessibilityViewIsModal>
    <View style={{ flex: 1, justifyContent: 'flex-end', ...LtrLayout }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: c.scrim }, animatedScrim]}><Pressable accessible={false} onPress={close} style={{ flex: 1 }} /></Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ maxHeight: '90%' }}>
        <Animated.View style={[{ backgroundColor: c.surfaceElevated, borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingBottom: Math.max(insets.bottom, 20), width: '100%', maxWidth: 640, alignSelf: 'center', borderWidth: 1, borderColor: c.line, overflow: 'hidden', ...elevation(dark, 'floating') }, animatedSheet]}>
          <GestureDetector gesture={gesture}><View accessible={false} style={{ height: 28, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 40, height: 4, backgroundColor: c.lineStrong, borderRadius: 2 }} /></View></GestureDetector>
          <View style={{ paddingHorizontal: 24, paddingBottom: 16, flexDirection: row, alignItems: 'center', gap: 12 }}><AppText variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</AppText><IconButton icon="close" label={isRtl ? 'إغلاق' : 'Close'} onPress={close} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 16 }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  </Modal>;
}
type Toast = { id: number; message: string; kind: 'success' | 'error' | 'info'; duration: number };
type ToastApi = { show: (message: string, kind?: Toast['kind'], duration?: number) => void };
const ToastContext = createContext<ToastApi | null>(null);
export function ToastProvider({ children }: PropsWithChildren) {
  const [toasts, setToasts] = useState<Toast[]>([]); const next = useRef(0); const insets = useSafeAreaInsets();
  const show = useCallback((message: string, kind: Toast['kind'] = 'info', duration = kind === 'error' ? 0 : 8000) => {
    setToasts(current => [...current.slice(-2), { id: ++next.current, message, kind, duration }]);
    AccessibilityInfo.announceForAccessibility(message);
  }, []);
  const dismiss = useCallback((id: number) => setToasts(items => items.filter(item => item.id !== id)), []);
  return <ToastContext.Provider value={{ show }}>{children}<View pointerEvents="box-none" style={{ position: 'absolute', top: Math.max(insets.top, 16) + 12, left: 20, right: 20, alignItems: 'center', gap: 8, zIndex: 10000 }}>{toasts.map(toast => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />)}</View></ToastContext.Provider>;
}
function ToastItem({ toast, dismiss }: { toast: Toast; dismiss: (id: number) => void }) {
  const { colors: c, dark, row, isRtl } = useDesignTheme();
  useEffect(() => { if (!toast.duration) return; const timer = setTimeout(() => dismiss(toast.id), toast.duration); return () => clearTimeout(timer); }, [toast.id, toast.duration, dismiss]);
  const color = toast.kind === 'error' ? c.danger : toast.kind === 'success' ? c.success : c.accentText;
  return <Entrance style={{ width: '100%', maxWidth: 520 }}><View accessibilityLiveRegion="polite" style={{ flexDirection: row, alignItems: 'center', gap: 12, backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: color, borderRadius: 8, padding: 12, ...elevation(dark, 'floating') }}><Ionicons name={toast.kind === 'error' ? 'alert-circle-outline' : toast.kind === 'success' ? 'checkmark-circle-outline' : 'information-circle-outline'} size={22} color={color} /><AppText variant="caption" style={{ flex: 1 }}>{toast.message}</AppText><IconButton icon="close" label={isRtl ? 'إخفاء التنبيه' : 'Dismiss notification'} onPress={() => dismiss(toast.id)} /></View></Entrance>;
}
export function useToast() { const toast = useContext(ToastContext); if (!toast) throw new Error('Wrap the app in ToastProvider.'); return toast; }

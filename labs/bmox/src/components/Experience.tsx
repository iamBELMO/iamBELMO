import { HorizonArt } from '@/design/HorizonArt';
import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { Radius } from '@/constants/theme';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

export function PageHeading({ title, description, action }: { label: string; title: string; description?: string; action?: ReactNode }) {
  const s = useS();

  const { isRtl } = usePreferences();
  return <View style={[s.heading, isRtl && s.rtl]}><View style={s.headingCopy}>

    <AppText variant="h1" style={s.title}>{title}</AppText>
    {description ? <AppText tone="secondary" style={s.description}>{description}</AppText> : null}
  </View>{action}</View>;
}

export function Notice({ message, onRetry, busy, kind = 'error' }: { message: string; onRetry?: () => void; busy?: boolean; kind?: 'error' | 'info' | 'success' }) {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { isRtl } = usePreferences();
  const color = kind === 'error' ? Colors.danger : kind === 'success' ? Colors.success : Colors.accentText;
  return <View accessibilityLiveRegion="polite" style={[s.notice, { borderColor: color }, isRtl && s.rtl]}>
    <Ionicons name={kind === 'error' ? 'alert-circle-outline' : kind === 'success' ? 'checkmark-circle-outline' : 'information-circle-outline'} size={21} color={color} />
    <AppText variant="caption" style={s.noticeText}>{message}</AppText>
    {onRetry ? <Pressable accessibilityRole="button" disabled={busy} onPress={onRetry} style={s.retry}>
      {busy ? <ActivityIndicator color={color} size="small" /> : <AppText variant="caption" style={{ color, fontWeight: '700' }}>Try again</AppText>}
    </Pressable> : null}
  </View>;
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { isRtl, translate } = usePreferences();
  return <View style={[s.search, isRtl && s.rtl]}><Ionicons name="search-outline" size={22} color={Colors.textSecondary} />
    <TextInput accessibilityLabel={translate(placeholder)} value={value} onChangeText={onChange} placeholder={translate(placeholder)}
      placeholderTextColor={Colors.textTertiary} style={[s.searchInput, isRtl && { textAlign: 'right' }]} autoCorrect={false} returnKeyType="search" />
    {value ? <Pressable accessibilityRole="button" accessibilityLabel={translate('Clear search')} onPress={() => onChange('')} style={s.clear}><Ionicons name="close-circle" size={20} color={Colors.textTertiary} /></Pressable> : null}
  </View>;
}

/** Brand illustration built from geometry; no downloaded media or animation loop. */
export function CareerOrbit({ compact = false }: { compact?: boolean }) { return <HorizonArt compact={compact} />; }

const useS = createThemedStyles(Colors => ({
  heading: { paddingTop: 30, paddingBottom: 24, flexDirection: 'row', alignItems: 'center', gap: 16 }, headingCopy: { flex: 1, minWidth: 0, gap: 9 }, labelRow: { flexDirection: 'row', gap: 9, alignItems: 'center' }, labelLine: { width: 22, height: 2, backgroundColor: Colors.accentText }, title: { letterSpacing: -1.2 }, description: { maxWidth: 620 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderWidth: 1, borderRadius: Radius.md, backgroundColor: Colors.surface, marginVertical: 10 }, noticeText: { flex: 1 }, retry: { minHeight: 44, minWidth: 58, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 48, borderWidth: 1, borderColor: Colors.line, borderRadius: 8, backgroundColor: Colors.canvas }, searchInput: { flex: 1, minWidth: 0, height: 46, fontSize: 16, color: Colors.text }, clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, rtl: { flexDirection: 'row-reverse' },
  orbit: { height: 460, backgroundColor: '#20321E', borderRadius: 32, overflow: 'hidden', position: 'relative' }, orbitCompact: { height: 365 }, gridLines: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', opacity: 0.055 }, gridLine: { flex: 1, borderEndWidth: 1, borderEndColor: '#FFFFFF' },
  ring: { position: 'absolute', width: 430, height: 430, borderRadius: 215, borderWidth: 1, borderColor: '#64785A', top: 34, left: 34, transform: [{ rotate: '-25deg' }, { scaleY: 0.75 }] }, ringInner: { width: 300, height: 300, borderRadius: 150, left: 96, top: 96, borderColor: '#315159' }, orbitTop: { margin: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, orbitMuted: { color: '#B9CDCD' }, liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#DDEAAD' },
  centerMark: { position: 'absolute', top: 98, right: 40, width: 110, height: 112, backgroundColor: '#DDEAAD', borderRadius: 28, transform: [{ rotate: '9deg' }], flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, centerLetter: { color: '#20321E', fontSize: 66, lineHeight: 82, fontWeight: '800' },
  orbitCard: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 17, borderWidth: 1, borderColor: '#4B6668', borderRadius: 18, backgroundColor: '#30482B', maxWidth: '88%' }, firstCard: { left: 24, top: 158, transform: [{ rotate: '-4deg' }] }, secondCard: { right: 24, top: 266, transform: [{ rotate: '3deg' }] }, cardIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#405638' }, orbitBottom: { position: 'absolute', bottom: 28, left: 26, right: 26, borderTopWidth: 1, borderTopColor: '#64785A', paddingTop: 20, flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
}));

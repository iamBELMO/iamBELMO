import { DirectionRail } from './DirectionRail';
import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/Typography';
import { IconButton } from '@/components/Buttons';
import { PressFeedback, useQuietMotion } from '@/design/Motion';
import { useDesignTheme } from '@/design/useDesignTheme';
import { marketFileUrl } from '@/lib/market/api';
import { money } from '@/lib/market/domain';
import type { MarketProject } from '@/lib/market/types';
import { CAREER_FIELDS } from '@/data/platform';
import { useCollection } from '@/providers/CollectionProvider';
export function ProjectImage({ path, title, ratio = 1.5, edge = false, style }: { path?: string; title: string; ratio?: number; edge?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors: c } = useDesignTheme(); const [source, setSource] = useState<{ path?: string; uri: string | null; failed: boolean }>({ uri: null, failed: false });
  useEffect(() => { let active = true; setSource({ path, uri: null, failed: false }); if (path) void marketFileUrl('market-previews', path).then(uri => { if (active) setSource({ path, uri, failed: false }); }).catch(() => { if (active) setSource({ path, uri: null, failed: true }); }); return () => { active = false; }; }, [path]);
  const available = source.path === path && source.uri && !source.failed;
  return <View style={[{ width: '100%', aspectRatio: ratio, backgroundColor: c.surfaceMuted, borderRadius: edge ? 0 : 12, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }, style]}>
    {available ? <Image accessibilityLabel={title} source={{ uri: source.uri! }} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setSource(s => ({ ...s, failed: true }))} /> : <AppText accessibilityLabel={title} variant="display" tone="secondary" style={{ textAlign: 'center', padding: 16 }}>{title.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')}</AppText>}
    {!edge && <View pointerEvents="none" style={{ ...StyleSheet.absoluteFillObject, borderWidth: 1, borderColor: c.line, borderRadius: 12 }} />}
  </View>;
}
export function CollectButton({ id }: { id: string }) {
  const { ids, toggle } = useCollection(); const selected = ids.includes(id); const { colors: c, isRtl } = useDesignTheme(); const quiet = useQuietMotion(); const scale = useSharedValue(1);
  const animation = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <PressFeedback accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={isRtl ? (selected ? 'إزالة من المجموعة' : 'أضف إلى مجموعتي') : (selected ? 'Remove from collection' : 'Collect project')} onPress={event => { event.stopPropagation(); toggle(id); if (!quiet) scale.value = withSequence(withTiming(1.15, { duration: 80 }), withTiming(1, { duration: 80 })); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Animated.View style={animation}><Ionicons name={selected ? 'bookmark' : 'bookmark-outline'} size={24} color={selected ? c.accent : c.textSecondary} /></Animated.View></PressFeedback>;
}
export function WallLabel({ project: p, large = false, collect = true }: { project: MarketProject; large?: boolean; collect?: boolean }) {
  const { colors: c, isRtl, row } = useDesignTheme(); const field = CAREER_FIELDS.find(f => f.slug === p.field_slug);
  const year = new Date(p.created_at).getFullYear();
  return <View style={{ borderTopWidth: 1, borderColor: c.line, marginTop: 12, paddingTop: 8, gap: 4 }}>
    <View style={{ flexDirection: row, alignItems: 'flex-start', gap: 4 }}><AppText variant={large ? 'h1' : 'bodyStrong'} numberOfLines={large ? undefined : 3} style={{ flex: 1, minWidth: 0 }}>{p.title}</AppText>{collect && <CollectButton id={p.id} />}</View>
    <AppText variant="caption" tone="secondary">{[p.seller_name, isRtl ? field?.nameAr : field?.name, Number.isFinite(year) ? year : null].filter(Boolean).join(' · ')}</AppText>
    <AppText variant="caption" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>{money(p.price, isRtl)} · {p.hours} {isRtl ? 'ساعة عمل' : 'hrs'}</AppText>
  </View>;
}
export function GalleryTile({ project, ratio = 1, onOpen }: { project: MarketProject; ratio?: number; onOpen: () => void }) {
  const [hover, setHover] = useState(false); const quiet = useQuietMotion();
  return <View style={{ minWidth: 0, gap: 0 }}><PressFeedback accessibilityRole="button" accessibilityLabel={project.title} onPress={onOpen} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={{ ...(Platform.OS === 'web' && hover && !quiet ? { top: -4, boxShadow: '0 8px 18px rgba(20,23,21,0.08)' } : {}), borderRadius: 12 }}><ProjectImage path={project.preview_paths[0]} title={project.title} ratio={ratio} /></PressFeedback><WallLabel project={project} /></View>;
}
/** Gesture is horizontal-only so vertical page scrolling remains available. */
export function FeaturedShowing({ items, onOpen }: { items: MarketProject[]; onOpen: (p: MarketProject) => void }) {
  const [index, setIndex] = useState(0); const { colors: c, isRtl, row } = useDesignTheme(); const count = Math.min(5, items.length); const current = Math.min(index, Math.max(0, count - 1));
  const change = (delta: number) => setIndex((current + delta + count) % count);
  const gesture = Gesture.Pan().activeOffsetX([-24, 24]).failOffsetY([-16, 16]).onEnd(e => { if (Math.abs(e.translationX) > 40) runOnJS(change)((e.translationX < 0 ? 1 : -1) * (isRtl ? -1 : 1)); });
  if (!count) return null;
  const p = items[current];
  return <View><GestureDetector gesture={gesture}><Animated.View><PressFeedback accessibilityRole="button" accessibilityLabel={p.title} onPress={() => onOpen(p)}><ProjectImage path={p.preview_paths[0]} title={p.title} edge /></PressFeedback></Animated.View></GestureDetector>
    <View style={{ paddingHorizontal: 20 }}><View style={{ flexDirection: row, alignItems: 'center', gap: 4 }}>
      <IconButton icon={isRtl ? 'chevron-forward' : 'chevron-back'} label={isRtl ? 'المشروع السابق' : 'Previous project'} onPress={() => change(-1)} />
      {items.slice(0, count).map((item, i) => <PressFeedback key={item.id} accessibilityRole="button" accessibilityLabel={`${isRtl ? 'مشروع' : 'Project'} ${i + 1}: ${item.title}`} accessibilityState={{ selected: i === current }} onPress={() => setIndex(i)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}><View style={{ height: 2, backgroundColor: i === current ? c.text : c.line }} /></PressFeedback>)}
      <IconButton icon={isRtl ? 'chevron-back' : 'chevron-forward'} label={isRtl ? 'المشروع التالي' : 'Next project'} onPress={() => change(1)} />
    </View><WallLabel project={p} large /><PressFeedback accessibilityRole="button" onPress={() => onOpen(p)} style={{ minHeight: 48, justifyContent: 'center' }}><AppText variant="bodyStrong">{isRtl ? 'شاهد المشروع ←' : 'View project →'}</AppText></PressFeedback></View>
  </View>;
}
export function ProjectImageGallery({ paths, title }: { paths: string[]; title: string }) {
  const [index, setIndex] = useState(0); const { row, isRtl, colors: c } = useDesignTheme(); const current = Math.min(index, Math.max(0, paths.length - 1));
  const change = (delta: number) => setIndex((current + delta + Math.max(1, paths.length)) % Math.max(1, paths.length));
  const gesture = Gesture.Pan().activeOffsetX([-24, 24]).failOffsetY([-16, 16]).onEnd(e => { if (Math.abs(e.translationX) > 40) runOnJS(change)((e.translationX < 0 ? 1 : -1) * (isRtl ? -1 : 1)); });
  return <View style={{ gap: 8 }}><GestureDetector gesture={gesture}><Animated.View><ProjectImage edge path={paths[current]} title={`${title} ${current + 1}`} /></Animated.View></GestureDetector>
    {!!paths.length && <View style={{ flexDirection: row, alignItems: 'center', justifyContent: 'space-between' }}><IconButton icon={isRtl ? 'chevron-forward' : 'chevron-back'} label={isRtl ? 'الصورة السابقة' : 'Previous image'} onPress={() => change(-1)} /><AppText variant="caption" style={{ fontVariant: ['tabular-nums'], writingDirection:'ltr', textAlign:'center' }}>{current + 1} / {paths.length}</AppText><IconButton icon={isRtl ? 'chevron-back' : 'chevron-forward'} label={isRtl ? 'الصورة التالية' : 'Next image'} onPress={() => change(1)} /></View>}
    {paths.length > 1 && <DirectionRail>{paths.map((path, i) => <PressFeedback key={path} accessibilityRole="button" accessibilityLabel={`${isRtl ? 'صورة' : 'Image'} ${i + 1}`} accessibilityState={{ selected: current === i }} onPress={() => setIndex(i)} style={{ width: 64, paddingBottom: 4, borderBottomWidth: 2, borderColor: current === i ? c.text : 'transparent' }}><ProjectImage path={path} title={title} ratio={1} /></PressFeedback>)}</DirectionRail>}
  </View>;
}

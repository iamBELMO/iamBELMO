import { useEffect, useRef, type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useDesignTheme } from '@/design/useDesignTheme';

/** Keep the first item visible at the logical start, including horizontal RTL lists. */
export function DirectionRail({ children, gap = 8 }: { children: ReactNode; gap?: number }) {
  const { isRtl, row } = useDesignTheme();
  const rail = useRef<ScrollView>(null);
  const positioned = useRef(false);
  useEffect(() => { positioned.current = false; }, [isRtl]);
  return <ScrollView key={isRtl ? 'rtl' : 'ltr'} ref={rail} horizontal showsHorizontalScrollIndicator={false}
    onContentSizeChange={() => {
      if (positioned.current) return;
      positioned.current = true;
      if (isRtl) rail.current?.scrollToEnd({ animated: false });
      else rail.current?.scrollTo({ x: 0, animated: false });
    }} contentContainerStyle={{ flexDirection: row, gap, paddingVertical: 4 }}>{children}</ScrollView>;
}

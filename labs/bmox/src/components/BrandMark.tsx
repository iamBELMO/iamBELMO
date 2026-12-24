import { Image, View, Text } from 'react-native';
import { BMOX_LOGO } from '@/constants/brand';
import { Font, LtrLayout } from '@/constants/theme';
/** The source artwork is never tinted or mirrored by the theme or language. */
export function BrandMark({ compact = false, markOnly = false }: { inverse?: boolean; compact?: boolean; markOnly?: boolean }) {
  return <View accessibilityLabel="BMOX" style={{ ...LtrLayout, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
    <Image source={BMOX_LOGO} resizeMode="contain" accessible={false} style={{ width: compact ? 28 : 36, height: compact ? 28 : 36 }} />
    {!markOnly && <Text style={{ color: '#142342', fontFamily: Font.bold, fontSize: compact ? 18 : 22, lineHeight: compact ? 28 : 36, writingDirection: 'ltr' }}>BMOX</Text>}
  </View>;
}

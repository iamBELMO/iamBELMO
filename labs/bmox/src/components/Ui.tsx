import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { Radius, Space } from '@/constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  const styles = useStyles();

  return (
    <View style={styles.sectionHeader}>
      <AppText variant="h3">{title}</AppText>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={{ minHeight: 48, justifyContent: 'center' }} hitSlop={4}>
          <AppText variant="caption" style={styles.actionText}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SkillChip({
  label,
  dark = false,
  accent = false,
}: {
  label: string;
  dark?: boolean;
  accent?: boolean;
}) {
  const styles = useStyles();

  return (
    <View style={[styles.chip, dark && styles.chipDark, accent && styles.chipAccent]}>
      <AppText
        variant="caption"
        tone={dark ? 'inverse' : 'secondary'}
        style={accent && styles.chipAccentText}>
        {label}
      </AppText>
    </View>
  );
}

export function VerifiedBadge({ label = 'Verified' }: { label?: string }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return (
    <View style={styles.verified}>
      <Ionicons name="checkmark-circle" size={13} color={Colors.success} />
      <AppText variant="caption" style={styles.verifiedText}>
        {label}
      </AppText>
    </View>
  );
}

export function MatchPill({ value, inverse = false }: { value: number; inverse?: boolean }) {
  const styles = useStyles();

  return (
    <View style={[styles.matchPill, inverse && styles.matchPillInverse]}>
      <View style={[styles.matchDot, inverse && styles.matchDotInverse]} />
      <AppText variant="caption" style={[styles.matchText, inverse && styles.matchTextInverse]}>
        {value}% match
      </AppText>
    </View>
  );
}

const useStyles = createThemedStyles(Colors => ({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Space.md,
  },
  actionText: {
    color: Colors.accentText,
    fontWeight: '700',
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.pill,
  },
  chipDark: {
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  chipAccent: {
    backgroundColor: Colors.violetSoft,
  },
  chipAccentText: {
    color: Colors.accentText,
  },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.successSoft,
  },
  verifiedText: {
    color: Colors.success,
    fontSize: 11,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueSoft,
  },
  matchPillInverse: {
    backgroundColor: Colors.violet,
  },
  matchDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.violet,
  },
  matchDotInverse: {
    backgroundColor: Colors.white,
  },
  matchText: {
    color: Colors.accentText,
    fontWeight: '700',
  },
  matchTextInverse: {
    color: Colors.white,
  },
}));

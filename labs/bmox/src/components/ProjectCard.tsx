import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { SkillChip } from '@/components/Ui';
import { Radius, Space } from '@/constants/theme';
import { Project } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

export function ProjectCard({ project }: { project: Project }) {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.visual, { backgroundColor: project.accent }]}>
        <View style={styles.gridLineOne} />
        <View style={styles.gridLineTwo} />
        <View style={styles.visualIcon}>
          <Ionicons name="cube-outline" size={28} color={Colors.white} />
        </View>
        <View style={styles.yearPill}>
          <AppText variant="caption" tone="inverse">
            {project.year}
          </AppText>
        </View>
      </View>
      <View style={styles.content}>
        <View style={styles.categoryRow}>
          <AppText variant="eyebrow" style={{ color: project.accent }}>
            {project.category}
          </AppText>
          {project.verified ? (
            <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
          ) : null}
        </View>
        <AppText variant="h3">{project.title}</AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={2}>
          {project.description}
        </AppText>
        <View style={styles.skills}>
          {project.skills.map((skill) => (
            <SkillChip key={skill} label={skill} />
          ))}
        </View>
        <View style={styles.proofRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.accentText} />
          <AppText variant="caption" style={styles.proofText}>
            {project.proofCount} proof items attached
          </AppText>
          <Ionicons name={directionRtl ? 'arrow-back' : 'arrow-forward'} size={16} color={Colors.textTertiary} />
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = createThemedStyles(Colors => ({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  visual: {
    height: 122,
    padding: Space.lg,
    overflow: 'hidden',
  },
  gridLineOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.23)',
    right: -45,
    top: -82,
  },
  gridLineTwo: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    right: -10,
    top: -46,
  },
  visualIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(0,0,0,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearPill: {
    position: 'absolute',
    bottom: Space.md,
    right: Space.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: Radius.pill,
  },
  content: {
    padding: Space.lg,
    gap: Space.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skills: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: Space.xs,
  },
  proofRow: {
    marginTop: Space.sm,
    paddingTop: Space.md,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  proofText: {
    color: Colors.accentText,
    fontWeight: '700',
    flex: 1,
  },
}));

import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { Radius, Space } from '@/constants/theme';
import { View } from 'react-native';

type Metric = {
  label: string;
  value: number;
  color?: string;
};

export function MatchBreakdown({ metrics }: { metrics: Metric[] }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  return (
    <View style={styles.container}>
      {metrics.map((metric) => (
        <View key={metric.label} style={styles.metric}>
          <View style={styles.labelRow}>
            <AppText variant="caption" tone="secondary">
              {metric.label}
            </AppText>
            <AppText variant="caption" style={styles.value}>
              {metric.value}%
            </AppText>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${metric.value}%`,
                  backgroundColor: metric.color ?? Colors.violet,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(Colors => ({
  container: {
    gap: Space.md,
  },
  metric: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  value: {
    fontWeight: '700',
  },
  track: {
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: 7,
    borderRadius: Radius.pill,
  },
}));

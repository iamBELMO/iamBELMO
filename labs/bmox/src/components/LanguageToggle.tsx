import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { Radius, Space } from '@/constants/theme';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from 'react-native';

export function LanguageToggle({ inverse = false }: { inverse?: boolean }) {
  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const { language, toggleLanguage } = usePreferences();

  return (
    <Pressable
      accessibilityLabel={language === 'en' ? 'Switch to Arabic' : 'Switch to English'}
      accessibilityRole="button"
      onPress={toggleLanguage}
      style={({ pressed }) => [
        styles.button,
        inverse && styles.inverse,
        pressed && styles.pressed,
      ]}>
      <Ionicons
        name="language-outline"
        size={16}
        color={inverse ? Colors.white : Colors.violet}
      />
      <AppText
        variant="caption"
        tone={inverse ? 'inverse' : 'default'}
        style={!inverse ? styles.label : undefined}>
        {language === 'en' ? 'العربية' : 'EN'}
      </AppText>
    </Pressable>
  );
}

const useStyles = createThemedStyles(Colors => ({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  inverse: {
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  label: {
    color: Colors.accentText,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
}));

import { useDesignTheme } from '@/design/useDesignTheme';
import { Font } from '@/constants/theme';
import { WorkspaceNavigation } from '@/components/WorkspaceNavigation';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Platform, useWindowDimensions } from 'react-native';

const iconForRoute: Record<string, { active: keyof typeof Ionicons.glyphMap; idle: keyof typeof Ionicons.glyphMap }> = {
  home: { active: 'home', idle: 'home-outline' },
  discover: { active: 'search', idle: 'search-outline' },
  matches: { active: 'sparkles', idle: 'sparkles-outline' },
  messages: { active: 'chatbubbles', idle: 'chatbubbles-outline' },
  profile: { active: 'person', idle: 'person-outline' },
};

export default function TabsLayout() {
  const { colors: Colors } = useDesignTheme();

  const { t, isRtl, language } = usePreferences();
  const { width } = useWindowDimensions();
  return (
    <Tabs
      initialRouteName="home"
      tabBar={(props) => <WorkspaceNavigation {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarPosition: Platform.OS === 'web' && width >= 1100 ? (isRtl ? 'right' : 'left') : 'bottom',
        sceneStyle: { backgroundColor: Colors.canvas },
        tabBarActiveTintColor: Colors.violet,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: {
          fontFamily: Font.medium,
          fontSize: 10,
          fontWeight: '600',
          marginTop: 1,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = iconForRoute[route.name] ?? iconForRoute.home;
          return <Ionicons name={focused ? icons.active : icons.idle} size={size} color={color} />;
        },
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 84 : 66,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 20 : 8,
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.line,
          elevation: 0,
          shadowColor: 'transparent',
        },
      })}>
      <Tabs.Screen name="home" options={{ title: t('home') }} />
      <Tabs.Screen name="discover" options={{ title: t('discover') }} />
      <Tabs.Screen name="marketplace" options={{ title: language === 'ar' ? 'المشاريع' : 'Projects' }} />
      <Tabs.Screen name="matches" options={{ title: t('matches') }} />
      <Tabs.Screen name="messages" options={{ title: t('inbox') }} />
      <Tabs.Screen name="profile" options={{ title: t('profile') }} />
    </Tabs>
  );
}

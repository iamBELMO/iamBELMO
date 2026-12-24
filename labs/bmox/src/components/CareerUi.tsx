import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ScreenHeader } from "@/components/PlatformUi";
import { AppText } from "@/components/Typography";
import { ContentWidth } from "@/constants/theme";
export function CareerPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: ContentWidth,
            alignSelf: "center",
            gap: 18,
          }}
        >
          <ScreenHeader
            title={title}
            eyebrow="BMOX / CAREER"
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          />
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function CareerCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  const careerStyles = useCareerStyles();

  return (
    <View style={careerStyles.card}>
      {title ? <AppText variant="h3">{title}</AppText> : null}
      {children}
    </View>
  );
}
export const useCareerStyles = createThemedStyles(Colors => ({
  card: {
    padding: 22,
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: 12,
    padding: 12,
    color: Colors.text,
    backgroundColor: Colors.canvas,
  },
  muted: { color: Colors.textSecondary },
  error: { color: Colors.danger },
}));

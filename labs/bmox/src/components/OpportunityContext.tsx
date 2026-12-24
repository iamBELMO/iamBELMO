import { useEffect, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { AppButton } from "@/components/Buttons";
import { AppText } from "@/components/Typography";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useCareerStyles } from "@/components/CareerUi";
export function OpportunityContext({
  conversationId,
}: {
  conversationId: string;
}) {
  const s = useCareerStyles();

  const router = useRouter();
  const { language } = usePreferences();
  const ar = language === "ar";
  const [context, setContext] = useState<{
    id: string;
    title: string;
    company: string;
    application_id: string | null;
    can_manage: boolean;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    supabase
      .rpc("conversation_opportunity", { p_conversation_id: conversationId })
      .then(({ data, error }) => {
        if (active) {
          setContext(data);
          setFailed(Boolean(error));
        }
      });
    return () => {
      active = false;
    };
  }, [conversationId, attempt]);
  if (failed)
    return (
      <AppButton
        variant="ghost"
        label={ar ? "إعادة تحميل معلومات الفرصة" : "Retry opportunity details"}
        onPress={() => setAttempt((x) => x + 1)}
      />
    );
  if (!context) return null;
  return (
    <View style={{ ...s.card, padding: 12, marginBottom: 8 }}>
      <AppText variant="bodyStrong">{context.title}</AppText>
      <AppText variant="caption">{context.company}</AppText>
      <View style={s.row}>
        <AppButton
          variant="ghost"
          label={ar ? "عرض الفرصة" : "View opportunity"}
          onPress={() =>
            router.push({ pathname: "/job/[id]", params: { id: context.id } })
          }
        />
        {context.application_id ? (
          <AppButton
            variant="ghost"
            label={ar ? "الطلب والمقابلة" : "Application & interview"}
            onPress={() =>
              context.can_manage
                ? router.push({
                    pathname: "/employer/jobs/[id]/applications",
                    params: { id: context.id, title: context.title },
                  })
                : router.push("/applications")
            }
          />
        ) : null}
      </View>
    </View>
  );
}

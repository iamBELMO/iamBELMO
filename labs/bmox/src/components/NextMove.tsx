import { useDesignTheme as useDirectionTheme , createThemedStyles } from '@/design/useDesignTheme';
import { useCallback, useState } from "react";
import { View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { AppText } from "@/components/Typography";
import { AppButton } from "@/components/Buttons";

import { usePreferences } from "@/providers/PreferencesProvider";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/production";
export function NextMove() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const s = useS();

  const { user, profile } = useAuth();
  const { language } = usePreferences();
  const ar = language === "ar";
  const router = useRouter();
  const [latest, setLatest] = useState<{
    scope: string;
    updated_at: string;
  } | null>(null);
  const [interview, setInterview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      if (!user || profile?.account_type !== "candidate") return;
      setLoading(true);
      setError("");
      Promise.all([
        supabase
          .from("preparation_workspaces")
          .select("scope,updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(1),
        supabase.rpc("my_interviews"),
      ])
        .then(([work, meetings]) => {
          if (!active) return;
          if (work.error) throw work.error;
          if (meetings.error) throw meetings.error;
          setLatest(work.data?.[0] ?? null);
          const upcoming = (meetings.data ?? [])
            .filter(
              (m: {
                starts_at: string;
                status: string;
                candidate_response: string;
              }) =>
                m.status === "scheduled" &&
                m.candidate_response !== "declined" &&
                Date.parse(m.starts_at) > Date.now(),
            )
            .sort(
              (a: { starts_at: string }, b: { starts_at: string }) =>
                Date.parse(a.starts_at) - Date.parse(b.starts_at),
            );
          setInterview(upcoming[0]?.starts_at ?? null);
        })
        .catch((e) => {
          if (active) setError(errorMessage(e));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [user, profile?.account_type, attempt]),
  );
  if (profile?.account_type !== "candidate") return null;
  return (
    <View style={s.box}>
      <AppText variant="eyebrow" tone="accent">
        {ar ? "مساحتك اليوم" : "YOUR NEXT MOVE"}
      </AppText>
      <AppText variant="h2">
        {ar ? "خطوة صغيرة. استعداد أقوى." : "One focused step forward."}
      </AppText>
      {loading ? (
        <AppText>{ar ? "جارٍ تحميل نشاطك…" : "Loading your activity…"}</AppText>
      ) : error ? (
        <>
          <AppText>{error}</AppText>
          <AppButton
            label={ar ? "إعادة المحاولة" : "Retry"}
            variant="outline"
            onPress={() => setAttempt((x) => x + 1)}
          />
        </>
      ) : (
        <>
          <AppText tone="secondary">
            {latest
              ? ar
                ? "كمّل آخر مساحة تدريب حفظتها."
                : "Continue your most recently saved preparation."
              : ar
                ? "ابدأ خطة، أنجز مهمة، وتدرّب على المقابلة."
                : "Build a plan, complete a task and rehearse an interview."}
          </AppText>
          {interview ? (
            <AppText>
              {ar ? "مقابلتك القادمة: " : "Next interview: "}
              {new Date(interview).toLocaleString(ar ? "ar-JO" : "en-GB", {
                timeZone: "Asia/Amman",
              })}{" "}
              {ar ? "بتوقيت الأردن" : "Jordan time"}
            </AppText>
          ) : null}
        </>
      )}
      <View style={s.row}>
        <AppButton
          label={ar ? "افتح مساحة الاستعداد" : "Open preparation studio"}
          variant="ghost"
          icon={directionRtl ? 'arrow-back' : 'arrow-forward'}
          onPress={() =>
            router.push({
              pathname: "/preparation",
              params:
                latest && latest.scope !== "general"
                  ? { job: latest.scope }
                  : {},
            })
          }
        />
        <AppButton
          label={ar ? "طلباتي ومقابلاتي" : "Applications & interviews"}
          variant="outline"
          onPress={() => router.push("/applications")}
        />
      </View>
    </View>
  );
}
const useS = createThemedStyles(Colors => ({
  box: {
    marginTop: 22,
    paddingVertical: 24,
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.canvas,
    gap: 14,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
}));

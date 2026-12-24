import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  CareerCard,
  CareerPage,
  useCareerStyles,
} from "@/components/CareerUi";
import { AppText } from "@/components/Typography";
import { AppButton } from "@/components/Buttons";
import { Notice } from "@/components/Experience";
import { OptionChip } from "@/components/PlatformUi";
import { usePreferences } from "@/providers/PreferencesProvider";
import { supabase } from "@/lib/supabase";
import { STAGES } from "@/lib/workspace";
import { errorMessage } from "@/lib/production";
import { startJobConversation } from "@/lib/messaging";
import { watchForeground } from "@/lib/foreground";
type Application = {
  id: string;
  job_id: string;
  title: string;
  company: string;
  stage: string;
  submitted_at: string;
  history: { stage: string; occurred_at: string }[];
};
type Interview = {
  id: string;
  application_id: string;
  starts_at: string;
  duration_minutes: number;
  location_type: string;
  location_text: string | null;
  status: string;
  candidate_response: string;
};
export default function Applications() {
  const s = useCareerStyles();

  const { language } = usePreferences();
  const ar = language === "ar";
  const t = (e: string, a: string) => (ar ? a : e);
  const router = useRouter();
  const [items, setItems] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const guard = useRef(false);
  const reload = useRef(() => {});
  useFocusEffect(
    useCallback(() => {
      let active = true;
      let pending = false;
      const load = async () => {
        if (pending) return;
        pending = true;
        try {
          const [a, i] = await Promise.all([
            supabase.rpc("my_application_workspace"),
            supabase.rpc("my_interviews"),
          ]);
          if (a.error) throw a.error;
          if (i.error) throw i.error;
          if (active) {
            setItems(a.data ?? []);
            setInterviews(i.data ?? []);
            setError(null);
          }
        } catch (e) {
          if (active) setError(errorMessage(e));
        } finally {
          pending = false;
          if (active) setLoading(false);
        }
      };
      reload.current = () => void load();
      void load();
      const stop = watchForeground(() => void load());
      return () => {
        active = false;
        stop();
        reload.current = () => {};
      };
    }, []),
  );
  async function run(fn: () => Promise<void>) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      await fn();
      reload.current();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <CareerPage title={t("My applications", "طلبات التوظيف")}>
      <View style={s.row}>
        <OptionChip
          label={t("All", "الكل")}
          selected={filter === "all"}
          onPress={() => setFilter("all")}
        />
        {Object.entries(STAGES).map(([key, labels]) => (
          <OptionChip
            key={key}
            label={labels[ar ? 1 : 0]}
            selected={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
      </View>
      {error ? (
        <Notice message={error} onRetry={() => reload.current()} />
      ) : null}
      {loading ? (
        <AppText>{t("Loading applications…", "جارٍ تحميل الطلبات…")}</AppText>
      ) : !items.length ? (
        <AppText>
          {t(
            "Your submitted applications will appear here.",
            "طلباتك المرسلة ستظهر هنا.",
          )}
        </AppText>
      ) : null}
      {items
        .filter((x) => filter === "all" || x.stage === filter)
        .map((x) => (
          <CareerCard key={x.id} title={x.title}>
            <AppText tone="secondary">{x.company}</AppText>
            <AppText variant="h3">
              {STAGES[x.stage]?.[ar ? 1 : 0] ?? x.stage}
            </AppText>
            {x.history.map((h, i) => (
              <AppText key={i} variant="caption">
                {STAGES[h.stage]?.[ar ? 1 : 0] ?? h.stage} ·{" "}
                {new Date(h.occurred_at).toLocaleString(ar ? "ar-JO" : "en-GB")}
              </AppText>
            ))}
            <AppText variant="caption">
              {t(
                "History is recorded from the workspace upgrade onward.",
                "السجل يوثّق التغييرات بدءًا من تحديث المساحة المهنية.",
              )}
            </AppText>
            {interviews
              .filter((i) => i.application_id === x.id)
              .map((i) => (
                <View key={i.id} style={s.card}>
                  <AppText variant="bodyStrong">
                    {t("Interview · Jordan time", "مقابلة · توقيت الأردن")}
                  </AppText>
                  <AppText>
                    {new Date(i.starts_at).toLocaleString(
                      ar ? "ar-JO" : "en-GB",
                      { timeZone: "Asia/Amman" },
                    )}{" "}
                    · {i.duration_minutes} {t("minutes", "دقيقة")}
                  </AppText>
                  <AppText selectable>{i.location_text}</AppText>
                  <AppText>
                    {i.status} · {i.candidate_response}
                  </AppText>
                  {i.status === "scheduled" ? (
                    <View style={s.row}>
                      {(["accepted", "declined"] as const).map((response) => (
                        <AppButton
                          key={response}
                          disabled={busy || i.candidate_response === response}
                          variant="outline"
                          label={
                            response === "accepted"
                              ? t("Accept", "قبول")
                              : t("Decline", "اعتذار")
                          }
                          onPress={() =>
                            void run(async () => {
                              const { error } = await supabase.rpc(
                                "respond_to_interview",
                                { p_id: i.id, p_response: response },
                              );
                              if (error) throw error;
                            })
                          }
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              ))}
            <AppButton
              label={t("Contact hiring team", "تواصل مع فريق التوظيف")}
              disabled={busy}
              variant="outline"
              onPress={() =>
                void run(async () => {
                  const id = await startJobConversation(x.job_id);
                  router.push({
                    pathname: "/messages/[id]",
                    params: { id, title: x.title },
                  });
                })
              }
            />
          </CareerCard>
        ))}
    </CareerPage>
  );
}

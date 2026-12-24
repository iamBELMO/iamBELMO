import { useEffect, useState } from "react";
import { View } from "react-native";
import { AppButton } from "@/components/Buttons";
import { AppText } from "@/components/Typography";
import { CareerCard } from "@/components/CareerUi";
import { usePreferences } from "@/providers/PreferencesProvider";
import { supabase } from "@/lib/supabase";
import { entries, type ProfessionalEntry } from "@/lib/workspace";
import { errorMessage } from "@/lib/production";
export function ApplicantDetails({
  candidateId,
  applicationId,
}: {
  candidateId: string;
  applicationId: string;
}) {
  const { language } = usePreferences();
  const ar = language === "ar";
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ProfessionalEntry[]>([]);
  const [interviews, setInterviews] = useState<
    {
      id: string;
      starts_at: string;
      candidate_response: string;
      status: string;
    }[]
  >([]);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([
      entries(candidateId),
      supabase
        .from("application_interviews")
        .select("id,starts_at,candidate_response,status")
        .eq("application_id", applicationId)
        .order("starts_at", { ascending: false }),
    ])
      .then(([e, i]) => {
        if (i.error) throw i.error;
        if (active) {
          setItems(e);
          setInterviews(i.data ?? []);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [open, candidateId, applicationId, attempt]);
  return (
    <View style={{ gap: 10 }}>
      <AppButton
        variant="outline"
        label={
          ar
            ? "السجل المهني وردود المقابلات"
            : "Professional record & interview responses"
        }
        onPress={() => {
          setOpen((v) => !v);
          setAttempt((n) => n + 1);
        }}
      />
      {open ? (
        <>
          {error ? <AppText>{error}</AppText> : null}
          {items.map((x) => (
            <CareerCard key={x.id} title={x.title}>
              <AppText>{x.organization}</AppText>
              <AppText>{x.description}</AppText>
              <AppText variant="caption">
                {ar
                  ? "أضافها صاحب الملف؛ ليست توثيقًا."
                  : "Self-reported, not verified."}
              </AppText>
            </CareerCard>
          ))}
          {interviews.map((i) => (
            <CareerCard key={i.id}>
              <AppText>
                {new Date(i.starts_at).toLocaleString(ar ? "ar-JO" : "en-GB", {
                  timeZone: "Asia/Amman",
                })}
              </AppText>
              <AppText>
                {i.status} · {i.candidate_response}
              </AppText>
              {i.status === "scheduled" ? (
                <AppButton
                  disabled={busy}
                  variant="outline"
                  label={ar ? "إلغاء الموعد" : "Cancel interview"}
                  onPress={() => {
                    setBusy(true);
                    void supabase
                      .from("application_interviews")
                      .update({ status: "cancelled" })
                      .eq("id", i.id)
                      .then(({ error }) => {
                        if (error) setError(errorMessage(error));
                        else setAttempt((n) => n + 1);
                        setBusy(false);
                      });
                  }}
                />
              ) : null}
            </CareerCard>
          ))}
          {!items.length && !interviews.length && !error ? (
            <AppText>{ar ? "لا توجد سجلات بعد." : "No records yet."}</AppText>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

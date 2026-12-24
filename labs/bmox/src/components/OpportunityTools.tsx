import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CareerCard, useCareerStyles } from "@/components/CareerUi";
import { AppText } from "@/components/Typography";
import { AppButton } from "@/components/Buttons";
import { PlatformField } from "@/components/PlatformUi";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { getCareerPreferences } from "@/lib/careerPlatform";
import { getMyCandidateSkillSlugs } from "@/lib/candidateProfile";
import { SKILL_OPTIONS } from "@/data/skills";
import { PATHS, explainMatch } from "@/lib/workspace";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/production";
import type { Job } from "@/types";
export function OpportunityTools({ job }: { job: Job }) {
  const s = useCareerStyles();

  const router = useRouter();
  const { user, profile } = useAuth();
  const { language } = usePreferences();
  const ar = language === "ar";
  const [reasons, setReasons] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);
  useEffect(() => {
    let active = true;
    if (profile?.account_type === "candidate")
      Promise.all([getCareerPreferences(), getMyCandidateSkillSlugs()])
        .then(([prefs, slugs]) => {
          if (active)
            setReasons(
              explainMatch(
                job,
                prefs,
                slugs.map(
                  (s) => SKILL_OPTIONS.find((x) => x.slug === s)?.name ?? s,
                ),
                ar,
              ),
            );
        })
        .catch(() => {
          if (active)
            setReasons([
              ar
                ? "تعذّر تحميل تفضيلاتك. لا يزال بإمكانك التقديم."
                : "Preferences could not load. You can still apply.",
            ]);
        });
    return () => {
      active = false;
    };
  }, [job, ar, profile?.account_type]);
  return (
    <View style={{ gap: 14, marginVertical: 18 }}>
      {profile?.account_type === 'candidate' ? <AppButton label={ar ? 'جهّز نفسك لهذه الفرصة' : 'Prepare for this opportunity'} icon="compass-outline" onPress={() => router.push({ pathname: '/preparation', params: { job: job.id } })} /> : null}
      <CareerCard title={ar ? "عن هذه الفرصة" : "About this opportunity"}>
        <AppText>
          {PATHS.find((p) => p[0] === job.opportunityPath)?.[ar ? 2 : 1] ??
            (ar ? "فرصة عمل" : "Opportunity")}
        </AppText>
        <AppText>
          {job.experienceRequired === false
            ? ar
              ? "لا تتطلب خبرة سابقة"
              : "No previous experience required"
            : job.experienceRequired === true
              ? ar
                ? "تتطلب خبرة سابقة"
                : "Previous experience required"
              : ar
                ? "راجع متطلبات الخبرة مع الشركة"
                : "Check experience requirements with the company"}
        </AppText>
        {job.companyId ? (
          <AppButton
            variant="outline"
            label={ar ? "صفحة الشركة والتوثيق" : "Company page & verification"}
            onPress={() =>
              router.push({
                pathname: "/company",
                params: { id: job.companyId },
              })
            }
          />
        ) : null}
      </CareerCard>
      {reasons.length ? (
        <CareerCard title={ar ? "لماذا قد تناسبك؟" : "Why it may fit"}>
          {reasons.map((text, i) => (
            <AppText key={i}>{text}</AppText>
          ))}
          <AppText variant="caption">
            {ar
              ? "مقارنة بالبيانات التي أضفتها؛ ليست تقييمًا لك أو قرار توظيف."
              : "A comparison with your stated preferences, not an assessment or hiring decision."}
          </AppText>
        </CareerCard>
      ) : null}
      <AppButton
        variant="ghost"
        label={ar ? "الإبلاغ عن الفرصة" : "Report opportunity"}
        onPress={() => setReportOpen((v) => !v)}
      />
      {reportOpen ? (
        <CareerCard>
          <PlatformField
            placeholder=""
            label={ar ? "سبب الإبلاغ" : "Reason for report"}
            value={reason}
            onChangeText={setReason}
            multiline
          />
          <AppButton
            disabled={busy}
            label={ar ? "إرسال البلاغ" : "Submit report"}
            onPress={() => {
              if (guard.current || !user) return;
              if (reason.trim().length < 5) {
                setNotice(ar ? "اكتب السبب أولًا." : "Enter a reason first.");
                return;
              }
              guard.current = true;
              setBusy(true);
              void supabase
                .from("opportunity_reports")
                .insert({
                  user_id: user.id,
                  job_id: job.id,
                  reason: reason.trim(),
                })
                .then(({ error }) => {
                  setNotice(
                    error && error.code !== "23505"
                      ? errorMessage(error)
                      : ar
                        ? "تم تسجيل البلاغ للمراجعة."
                        : "Report recorded for review.",
                  );
                  setBusy(false);
                  guard.current = false;
                });
            }}
          />
          {notice ? <AppText style={s.muted}>{notice}</AppText> : null}
        </CareerCard>
      ) : null}
    </View>
  );
}

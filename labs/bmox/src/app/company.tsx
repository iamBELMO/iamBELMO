import { useEffect, useState } from "react";
import { CompanyCommunity } from '@/components/CompanyCommunity';
import { CompanyReviewStatus } from '@/components/CompanyReviewStatus';
import { Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CareerPage, CareerCard } from "@/components/CareerUi";
import { AppText } from "@/components/Typography";
import { AppButton } from "@/components/Buttons";
import { PlatformField } from "@/components/PlatformUi";
import { Notice } from "@/components/Experience";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/production";
import { safeWebUrl } from "@/lib/workspace";
type Company = {
  id: string;
  name: string;
  description: string | null;
  city: string | null;
  website_url: string | null;
  verification_status: string;
  verified_at: string | null;
};
export default function CompanyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { companyWorkspace, user } = useAuth();
  const { language } = usePreferences();
  const t = (en: string, ar: string) => (language === "ar" ? ar : en);
  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<{ id: string; title: string }[]>([]);
  const [request, setRequest] = useState<{
    status: string;
    review_note: string | null;
  } | null>(null);
  const [reference, setReference] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const manager =
    companyWorkspace?.id === id && companyWorkspace?.role !== "viewer";
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [c, j] = await Promise.all([
          supabase
            .from("companies")
            .select(
              "id,name,description,city,website_url,verification_status,verified_at",
            )
            .eq("id", id)
            .single(),
          supabase
            .from("jobs")
            .select("id,title")
            .eq("company_id", id)
            .eq("status", "active")
            .order("published_at", { ascending: false }),
        ]);
        if (c.error) throw c.error;
        if (j.error) throw j.error;
        if (!active) return;
        setCompany(c.data);
        setJobs(j.data ?? []);
        setWebsite(c.data.website_url ?? "");
        if (manager) {
          const r = await supabase
            .from("company_verification_requests")
            .select("status,review_note")
            .eq("company_id", id)
            .maybeSingle();
          if (r.error) throw r.error;
          if (active) setRequest(r.data);
        }
      } catch (e) {
        if (active) setError(errorMessage(e));
      }
    })();
    return () => {
      active = false;
    };
  }, [id, manager, attempt]);
  return (
    <CareerPage title={company?.name ?? t("Company", "الشركة")}>
      {company ? <CompanyCommunity key={id} id={id} manager={manager} /> : null}
      {company && manager ? <CompanyReviewStatus companyId={id} /> : null}
      {error ? (
        <Notice
          message={error}
          onRetry={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
        />
      ) : null}
      {company ? (
        <CareerCard
          title={
            company.verification_status === "verified"
              ? t("Verified company", "شركة موثّقة")
              : t("Company not verified", "الشركة غير موثّقة")
          }
        >
          <AppText>{company.description}</AppText>
          <AppText>{company.city}</AppText>
          <AppText variant="caption">
            {t(
              "Verification confirms reviewed identity evidence, not a guarantee of every vacancy. Never pay an application fee.",
              "التوثيق يدل على مراجعة أدلة الهوية، ولا يضمن كل فرصة منشورة. لا تدفع رسومًا للتقديم.",
            )}
          </AppText>
          {company.website_url && safeWebUrl(company.website_url) ? (
            <AppButton
              label={t("Company website", "موقع الشركة")}
              variant="outline"
              onPress={() =>
                void Linking.openURL(safeWebUrl(company.website_url!)!)
              }
            />
          ) : null}
        </CareerCard>
      ) : null}
      {manager ? (
        <CareerCard
          title={t("Request identity verification", "طلب توثيق الهوية")}
        >
          {request ? (
            <>
              <AppText>{request.status}</AppText>
              <AppText>{request.review_note}</AppText>
            </>
          ) : (
            <>
              <PlatformField
                placeholder=""
                label={t("Registration reference", "مرجع تسجيل الشركة")}
                value={reference}
                onChangeText={setReference}
              />
              <PlatformField
                placeholder=""
                label={t("Official HTTPS website", "الموقع الرسمي HTTPS")}
                value={website}
                onChangeText={setWebsite}
              />
              <AppText>
                {t(
                  "A platform reviewer must check this evidence. Submitting does not grant a badge.",
                  "يجب أن يراجع مسؤول المنصة هذه الأدلة. الإرسال لا يمنح شارة تلقائيًا.",
                )}
              </AppText>
              <AppButton
                disabled={busy}
                label={t("Submit for review", "إرسال للمراجعة")}
                onPress={() => {
                  if (busy) return;
                  setBusy(true);
                  void supabase
                    .from("company_verification_requests")
                    .insert({
                      company_id: id,
                      submitted_by: user!.id,
                      registration_reference: reference.trim(),
                      official_website: website.trim(),
                    })
                    .then(({ error }) => {
                      if (error) setError(errorMessage(error));
                      else setRequest({ status: "pending", review_note: null });
                      setBusy(false);
                    });
                }}
              />
            </>
          )}
        </CareerCard>
      ) : null}
      {jobs.map((j) => (
        <CareerCard key={j.id} title={j.title}>
          <AppButton
            label={t("View opportunity", "عرض الفرصة")}
            variant="outline"
            onPress={() =>
              router.push({ pathname: "/job/[id]", params: { id: j.id } })
            }
          />
        </CareerCard>
      ))}
    </CareerPage>
  );
}

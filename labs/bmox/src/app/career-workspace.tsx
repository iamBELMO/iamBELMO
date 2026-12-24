import { useEffect, useRef, useState } from "react";
import { Linking, Switch, View } from "react-native";
import { useRouter } from "expo-router";
import {
  CareerCard,
  CareerPage,
  useCareerStyles,
} from "@/components/CareerUi";
import { AppButton } from "@/components/Buttons";
import { AppText } from "@/components/Typography";
import { OptionChip, PlatformField } from "@/components/PlatformUi";
import { Notice } from "@/components/Experience";
import { CAREER_FIELDS } from "@/data/platform";
import { SKILL_OPTIONS } from "@/data/skills";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import {
  entries,
  saveEntry,
  removeEntry,
  deliverySettings,
  saveDelivery,
  DEFAULT_DELIVERY,
  resumeHtml,
  type ProfessionalEntry,
  type DeliveryPreferences,
  type Portfolio,
} from "@/lib/workspace";
import { printResume } from "@/lib/printResume";
import { getMyCandidateSkillSlugs } from "@/lib/candidateProfile";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/production";

const KINDS = [
  ["training", "Training", "تدريب"],
  ["certificate", "Certificate", "شهادة"],
  ["practice", "Practical experience", "خبرة عملية"],
  ["publication", "Publication", "منشور علمي"],
  ["achievement", "Achievement", "إنجاز"],
] as const;
const EXAMPLES: Record<string, [string, string]> = {
  technology: [
    "Applications, systems, research and technical projects.",
    "تطبيقات وأنظمة وأبحاث ومشاريع تقنية.",
  ],
  business: [
    "Business cases, operations placements and team projects.",
    "دراسات أعمال وتدريب إداري ومشاريع جماعية.",
  ],
  finance: [
    "Accounting placements, financial analysis and professional certificates. No client financial records.",
    "تدريب محاسبي وتحليل مالي وشهادات مهنية، دون سجلات العملاء.",
  ],
  marketing: [
    "Campaigns, audience research, writing and measurable outcomes.",
    "حملات وبحوث جمهور وكتابة ونتائج قابلة للقياس.",
  ],
  design: [
    "Design portfolio, exhibitions, drawings and production work.",
    "ملف تصميم ومعارض ورسومات وأعمال إنتاجية.",
  ],
  operations: [
    "Tourism placements, logistics, event planning and hospitality.",
    "تدريب سياحي ولوجستيات وتنظيم فعاليات وضيافة.",
  ],
  science: [
    "Lab training, research methods, experiments and publications.",
    "تدريب مختبري ومناهج بحث وتجارب ومنشورات.",
  ],
  agriculture: [
    "Field placements, food quality, animal or plant research.",
    "تدريب حقلي وجودة أغذية وأبحاث نباتية أو حيوانية.",
  ],
  humanities: [
    "Translations, research, archives, writing and cultural work.",
    "ترجمات وأبحاث وأرشفة وكتابة وأعمال ثقافية.",
  ],
  "social-sciences": [
    "Field studies, community projects and research. Protect participant identities.",
    "دراسات ميدانية ومشاريع مجتمعية وأبحاث مع حماية هوية المشاركين.",
  ],
  healthcare: [
    "Clinical placements, professional certificates, patient-care skills. Never include patient identities.",
    "تدريب سريري وشهادات مهنية ومهارات الرعاية. لا تضف بيانات المرضى.",
  ],
  education: [
    "Teaching placements, subjects, lesson plans and classroom experience.",
    "تدريب ميداني ومواد التدريس وخطط الدروس والخبرة الصفية.",
  ],
  engineering: [
    "Design projects, site training, drawings and professional certificates.",
    "مشاريع تصميم وتدريب موقعي ومخططات وشهادات مهنية.",
  ],
  legal: [
    "Legal research, moot courts and supervised placements. Do not include client information.",
    "أبحاث قانونية ومحاكم صورية وتدريب تحت الإشراف، دون بيانات الموكلين.",
  ],
};
export default function CareerWorkspace() {
  const s = useCareerStyles();

  const router = useRouter();
  const { user, profile, candidateProfile, companyWorkspace } = useAuth();
  const { language } = usePreferences();
  const ar = language === "ar";
  const t = (en: string, a: string) => (ar ? a : en);
  const [tab, setTab] = useState("profile");
  const [items, setItems] = useState<ProfessionalEntry[]>([]);
  const [pref, setPref] = useState<DeliveryPreferences>(DEFAULT_DELIVERY);
  const [field, setField] = useState("");
  const [kind, setKind] = useState("training");
  const [title, setTitle] = useState("");
  const [org, setOrg] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [work, setWork] = useState<Portfolio["entries"]>([]);
  const [share, setShare] = useState<{
    share_id: string;
    enabled: boolean;
  } | null>(null);
  const [include, setInclude] = useState({
    bio: true,
    education: true,
    skills: true,
    entries: true,
  });
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const candidate = profile?.account_type === "candidate";
  useEffect(() => {
    let active = true;
    if (!user) return;
    setReady(false);
    setError(null);
    void (async () => {
      try {
        const p = await deliverySettings(user.id);
        if (!active) return;
        setPref(p);
        if (candidate) {
          const [rows, slugs, pub, experience, projects] = await Promise.all([
            entries(user.id),
            getMyCandidateSkillSlugs(),
            supabase
              .from("portfolio_publications")
              .select("share_id,enabled")
              .eq("user_id", user.id)
              .maybeSingle(),
            supabase
              .from("work_experiences")
              .select("job_title,company_name,description")
              .eq("user_id", user.id),
            supabase
              .from("projects")
              .select("title,category,summary")
              .eq("owner_id", user.id)
              .eq("status", "published"),
          ]);
          if (pub.error) throw pub.error;
          if (experience.error) throw experience.error;
          if (projects.error) throw projects.error;
          if (!active) return;
          setItems(rows);
          setSkills(slugs);
          setShare(pub.data);
          setWork([
            ...(experience.data ?? []).map((x) => ({
              title: x.job_title,
              organization: x.company_name,
              description: x.description,
            })),
            ...(projects.data ?? []).map((x) => ({
              title: x.title,
              organization: x.category ?? "",
              description: x.summary,
            })),
          ]);
        }
        if (active) setReady(true);
      } catch (e) {
        if (active) setError(errorMessage(e));
      }
    })();
    return () => {
      active = false;
    };
  }, [user, candidate, attempt]);
  async function run(fn: () => Promise<void>) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  const snapshot: Portfolio = {
    name: profile?.full_name ?? "",
    headline: profile?.headline ?? "",
    bio: include.bio ? (profile?.bio ?? "") : "",
    education: include.education
      ? [
          candidateProfile?.university,
          candidateProfile?.degree,
          candidateProfile?.graduation_year,
        ]
          .filter(Boolean)
          .join(" · ")
      : "",
    skills: include.skills
      ? skills.map((slug) => {
          const x = SKILL_OPTIONS.find((v) => v.slug === slug);
          return x ? (ar ? x.nameAr : x.name) : slug;
        })
      : [],
    entries: include.entries
      ? [
          ...items.map(({ title, organization, description }) => ({
            title,
            organization,
            description,
          })),
          ...work,
        ]
      : [],
  };
  async function publish() {
    const { data, error } = await supabase
      .from("portfolio_publications")
      .upsert(
        {
          user_id: user!.id,
          enabled: true,
          snapshot,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select("share_id,enabled")
      .single();
    if (error) throw error;
    setShare(data);
    setNotice(
      t(
        "Published. Anyone with this link can see the preview below.",
        "تم النشر. يستطيع أي شخص معه الرابط مشاهدة المعاينة أدناه.",
      ),
    );
  }
  const shareUrl = share
    ? `https://bmox.expo.app/portfolio?id=${share.share_id}`
    : "";
  return (
    <CareerPage title={t("Your career workspace", "مساحتك المهنية")}>
      {candidate ? <AppButton label={ar ? 'مساحة الاستعداد والتدريب' : 'Preparation & practice studio'} onPress={() => router.push('/preparation')} /> : null}
      <View style={s.row}>
        {(candidate
          ? [
              ["profile", "Professional record", "السجل المهني"],
              ["resume", "Resume & sharing", "السيرة والمشاركة"],
              ["alerts", "Notifications", "التنبيهات"],
            ]
          : [["alerts", "Notifications", "التنبيهات"]]
        ).map(([id, en, a]) => (
          <OptionChip
            key={id}
            label={t(en, a)}
            selected={tab === id}
            onPress={() => setTab(id)}
          />
        ))}
      </View>
      {error ? (
        <Notice message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : null}
      {notice ? <Notice kind="success" message={notice} /> : null}
      {!ready && !error ? (
        <AppText>{t("Loading workspace…", "جارٍ تحميل المساحة…")}</AppText>
      ) : null}
      {candidate ? (
        <View style={s.row}>
          <AppButton
            label={t("Track applications", "متابعة طلباتي")}
            onPress={() => router.push("/applications")}
            variant="outline"
          />
          <AppButton
            label={t("Career preferences", "تفضيلاتي المهنية")}
            onPress={() => router.push("/profile/preferences")}
            variant="outline"
          />
        </View>
      ) : companyWorkspace ? (
        <AppButton
          label={t("Company page & verification", "صفحة الشركة والتوثيق")}
          onPress={() =>
            router.push({
              pathname: "/company",
              params: { id: companyWorkspace.id },
            })
          }
        />
      ) : null}
      {candidate && tab === "profile" ? (
        <>
          <CareerCard
            title={t(
              "Evidence for your discipline",
              "أعمال وخبرات تناسب تخصصك",
            )}
          >
            <AppText tone="secondary">
              {t(
                "Choose your field and add real work, training or certificates. Entries are self-reported, not verified credentials.",
                "اختر مجالك وأضف أعمالك أو تدريبك أو شهاداتك. هذه معلومات يضيفها صاحبها وليست توثيقًا للشهادات.",
              )}
            </AppText>
            <View style={s.row}>
              {CAREER_FIELDS.map((f) => (
                <OptionChip
                  key={f.slug}
                  label={ar ? f.nameAr : f.name}
                  selected={field === f.slug}
                  onPress={() => setField(f.slug)}
                />
              ))}
            </View>
            <AppText>
              {EXAMPLES[field]?.[ar ? 1 : 0] ??
                t(
                  "Research, practical training, publications and work samples relevant to your discipline.",
                  "أبحاث وتدريب عملي ومنشورات ونماذج أعمال مرتبطة بتخصصك.",
                )}
            </AppText>
            <View style={s.row}>
              {KINDS.map(([id, en, a]) => (
                <OptionChip
                  key={id}
                  label={t(en, a)}
                  selected={kind === id}
                  onPress={() => setKind(id)}
                />
              ))}
            </View>
            <PlatformField
              placeholder=""
              label={t("Title", "العنوان")}
              value={title}
              onChangeText={setTitle}
            />
            <PlatformField
              placeholder=""
              label={t("Organization", "الجهة")}
              value={org}
              onChangeText={setOrg}
            />
            <PlatformField
              placeholder=""
              label={t("What you did", "ما الذي أنجزته؟")}
              value={description}
              onChangeText={setDescription}
              multiline
            />
            <PlatformField
              placeholder=""
              label={t(
                "Evidence URL (HTTPS, optional)",
                "رابط إثبات HTTPS (اختياري)",
              )}
              value={url}
              onChangeText={setUrl}
            />
            <AppButton
              disabled={busy || !ready}
              label={t("Add record", "إضافة سجل")}
              onPress={() =>
                void run(async () => {
                  if (!field || title.trim().length < 2)
                    throw new Error(
                      t(
                        "Choose a field and enter a title.",
                        "اختر المجال وأدخل عنوانًا.",
                      ),
                    );
                  await saveEntry({
                    user_id: user!.id,
                    field_slug: field,
                    kind,
                    title: title.trim(),
                    organization: org.trim(),
                    description: description.trim(),
                    evidence_url: url.trim() || null,
                  });
                  setItems(await entries(user!.id));
                  setTitle("");
                  setOrg("");
                  setDescription("");
                  setUrl("");
                })
              }
            />
          </CareerCard>
          {items.map((item) => (
            <CareerCard key={item.id} title={item.title}>
              <AppText tone="secondary">{item.organization}</AppText>
              <AppText>{item.description}</AppText>
              <AppText variant="caption">
                {t("Self-reported", "معلومات أضافها صاحب الملف")}
              </AppText>
              <AppButton
                variant="ghost"
                disabled={busy}
                label={t("Remove record", "حذف السجل")}
                onPress={() =>
                  void run(async () => {
                    await removeEntry(item.id);
                    setItems((v) => v.filter((x) => x.id !== item.id));
                  })
                }
              />
            </CareerCard>
          ))}
        </>
      ) : null}
      {candidate && tab === "resume" ? (
        <>
          <CareerCard
            title={t("Choose what to include", "اختر المعلومات التي ستظهر")}
          >
            <AppText>
              {t(
                "Name and headline are always included. Private CV files, messages and contact details are never included. The preview is the exact content used for export and publication.",
                "الاسم والعنوان المهني يظهران دائمًا. ملفات الـCV الخاصة والرسائل وبيانات التواصل لا تُنشر. المعاينة هي المحتوى المستخدم للتصدير والنشر.",
              )}
            </AppText>
            {(
              [
                ["bio", "Summary", "النبذة"],
                ["education", "Education", "التعليم"],
                ["skills", "Skills", "المهارات"],
                ["entries", "Work & experience", "الأعمال والخبرات"],
              ] as const
            ).map(([k, en, a]) => (
              <View style={s.row} key={k}>
                <Switch
                  value={include[k]}
                  onValueChange={(v) => setInclude((x) => ({ ...x, [k]: v }))}
                />
                <AppText>{t(en, a)}</AppText>
              </View>
            ))}
            <AppButton
              label={t("Export PDF / print", "تصدير PDF / طباعة")}
              disabled={busy || !ready}
              onPress={() =>
                void run(() => printResume(resumeHtml(snapshot, ar)))
              }
            />
            <AppText variant="caption">
              {t(
                "In your browser, select Save as PDF in the print dialog. Language follows your BMOX selection.",
                "في المتصفح اختر حفظ بصيغة PDF من نافذة الطباعة. اللغة تتبع اختيارك في BMOX.",
              )}
            </AppText>
            <AppButton
              variant="outline"
              label={t("Publish this preview", "نشر هذه المعاينة")}
              disabled={busy || !ready}
              onPress={() => void run(publish)}
            />
            {share?.enabled ? (
              <>
                <AppText selectable>{shareUrl}</AppText>
                <AppButton
                  variant="ghost"
                  label={t("Open public page", "فتح الصفحة العامة")}
                  onPress={() => void Linking.openURL(shareUrl)}
                />
                <AppButton
                  disabled={busy}
                  variant="outline"
                  label={t("Disable public link", "إيقاف الرابط العام")}
                  onPress={() =>
                    void run(async () => {
                      const { error } = await supabase
                        .from("portfolio_publications")
                        .update({ enabled: false })
                        .eq("user_id", user!.id);
                      if (error) throw error;
                      setShare((x) => (x ? { ...x, enabled: false } : null));
                    })
                  }
                />
                <AppText variant="caption">
                  {t(
                    "Disabling stops future access; previously downloaded copies cannot be recalled. Updates require publishing again.",
                    "الإيقاف يمنع الوصول مستقبلًا؛ النسخ المحمّلة سابقًا لا يمكن استرجاعها. تحديث الملف يتطلب نشره مجددًا.",
                  )}
                </AppText>
              </>
            ) : null}
          </CareerCard>
          <CareerCard title={snapshot.name}>
            <AppText>{snapshot.headline}</AppText>
            <AppText>{snapshot.bio}</AppText>
            <AppText>{snapshot.education}</AppText>
            <AppText>{snapshot.skills.join(" · ")}</AppText>
            {snapshot.entries.map((x, i) => (
              <View key={i}>
                <AppText variant="bodyStrong">
                  {x.title} · {x.organization}
                </AppText>
                <AppText>{x.description}</AppText>
              </View>
            ))}
          </CareerCard>
        </>
      ) : null}
      {tab === "alerts" || !candidate ? (
        <CareerCard
          title={t("Your notification choices", "تنبيهات على اختيارك")}
        >
          {(
            [
              ["jobs", "New opportunities", "فرص جديدة"],
              [
                "applications",
                "Applications & interviews",
                "الطلبات والمقابلات",
              ],
              ["messages", "Messages", "الرسائل"],
            ] as const
          ).map(([key, en, a]) => (
            <View style={s.row} key={key}>
              <Switch
                value={pref[key]}
                onValueChange={(value) =>
                  setPref((p) => ({ ...p, [key]: value }))
                }
              />
              <AppText>{t(en, a)}</AppText>
            </View>
          ))}
          <AppText>{t("Email delivery", "الإرسال بالبريد")}</AppText>
          <View style={s.row}>
            {(
              [
                ["off", "Off", "متوقف"],
                ["instant", "Immediate", "فوري"],
                ["daily", "Daily summary", "ملخص يومي"],
              ] as const
            ).map(([v, en, a]) => (
              <OptionChip
                key={v}
                label={t(en, a)}
                selected={pref.email_mode === v}
                onPress={() => setPref((p) => ({ ...p, email_mode: v }))}
              />
            ))}
          </View>
          <AppText tone="secondary">
            {t(
              "Email requires platform delivery setup and a confirmed email address. In-app notifications work independently. Daily summaries are queued after midnight in Jordan.",
              "البريد يحتاج تفعيل خدمة الإرسال للمنصة وبريدًا مؤكدًا. التنبيهات داخل التطبيق تعمل بشكل مستقل. الملخص اليومي يُجهّز بعد منتصف الليل بتوقيت الأردن.",
            )}
          </AppText>
          <AppButton
            disabled={busy || !ready}
            label={t("Save notification choices", "حفظ خيارات التنبيهات")}
            onPress={() =>
              void run(async () => {
                await saveDelivery(user!.id, pref);
                setNotice(
                  t("Notification choices saved.", "تم حفظ خيارات التنبيهات."),
                );
              })
            }
          />
          <AppButton
            variant="outline"
            label={t("Saved searches & locations", "البحث المحفوظ والمواقع")}
            onPress={() => router.push("/saved-searches")}
          />
        </CareerCard>
      ) : null}
    </CareerPage>
  );
}

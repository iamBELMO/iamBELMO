import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CareerPage, CareerCard, useCareerStyles } from "@/components/CareerUi";
import { AppText } from "@/components/Typography";
import { AppButton } from "@/components/Buttons";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";

import { loadDatabaseJob } from "@/lib/careerPlatform";
import { getMyCandidateSkillSlugs } from "@/lib/candidateProfile";
import { SKILL_OPTIONS } from "@/data/skills";
import { CAREER_FIELDS } from "@/data/platform";
import { errorMessage } from "@/lib/production";
import { supabase } from "@/lib/supabase";
import {
  MISSIONS,
  switchMission,
  emptyDocument,
  interviewQuestions,
  preparationPlan,
  say,
  type StudioDocument,
} from "@/lib/studio/content";
import {
  clearDraft,
  loadWorkspace,
  readDraft,
  saveWorkspace,
  writeDraft,
  type Workspace,
} from "@/lib/studio/storage";
import type { Job } from "@/types";

export default function PreparationScreen() {
  const s = useS();
  const careerStyles = useCareerStyles();
  const { colors: Colors } = useDesignTheme();

  const { job: query } = useLocalSearchParams<{ job?: string }>();
  const valid =
    !query ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      query,
    );
  const scope = query?.toLowerCase() || "general";
  const { user, profile } = useAuth();
  const { language } = usePreferences();
  const ar = language === "ar";
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [tab, setTab] = useState<"plan" | "lab" | "interview">("plan");
  const [question, setQuestion] = useState(0);
  const [job, setJob] = useState<Job | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [doc, setDoc] = useState<StudioDocument>(emptyDocument);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [pending, setPending] = useState<ReturnType<typeof readDraft>>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [reload, setReload] = useState(0);
  const [field, setField] = useState(CAREER_FIELDS[0].slug);
  const [shareOpen, setShareOpen] = useState(false);
  const gate = useRef(false);
  const candidate = profile?.account_type === "candidate";
  useEffect(() => {
    let active = true;
    if (!user || !candidate || !valid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    setPending(null);
    setNotice("");
    setShareOpen(false);
    setDeleteOpen(false);
    Promise.all([
      loadWorkspace(user.id, scope),
      query ? loadDatabaseJob(scope) : Promise.resolve(null),
      getMyCandidateSkillSlugs(),
    ])
      .then(([w, j, slugs]) => {
        if (!active) return;
        setWorkspace(w);
        setDoc(w?.document ?? emptyDocument());
        setJob(j);
        setSkills(
          slugs.map((s) => SKILL_OPTIONS.find((x) => x.slug === s)?.name ?? s),
        );
        setDirty(false);
        const local = readDraft(user.id, scope);
        if (
          local &&
          JSON.stringify(local.document) !==
            JSON.stringify(w?.document ?? emptyDocument())
        )
          setPending(local);
      })
      .catch((e) => {
        if (active) setLoadError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, scope, query, candidate, valid, reload]);
  const change = (next: StudioDocument) => {
    setDoc(next);
    setDirty(true);
    if (user && !writeDraft(user.id, scope, next, workspace?.version ?? 0))
      setNotice(
        ar
          ? "تعذر حفظ المسودة على الجهاز؛ استخدم حفظ الآن."
          : "Device draft unavailable; use Save now.",
      );
  };
  const toggle = (key: "checks" | "review", value: string) =>
    change({
      ...doc,
      [key]: doc[key].includes(value)
        ? doc[key].filter((x) => x !== value)
        : [...doc[key], value],
    });
  const save = async () => {
    if (gate.current || !user) return;
    gate.current = true;
    setBusy(true);
    setNotice("");
    try {
      const w = await saveWorkspace(scope, doc, workspace?.version ?? 0);
      setWorkspace(w);
      setDirty(false);
      clearDraft(user.id, scope);
      setNotice(ar ? "تم الحفظ في حسابك." : "Saved to your account.");
    } catch (e) {
      setNotice(errorMessage(e));
    } finally {
      gate.current = false;
      setBusy(false);
    }
  };
  const remove = async () => {
    if (gate.current || !user) return;
    gate.current = true;
    setBusy(true);
    try {
      if (workspace) {
        const { error } = await supabase
          .from("preparation_workspaces")
          .delete()
          .eq("id", workspace.id)
          .eq("user_id", user.id);
        if (error) throw error;
      }
      clearDraft(user.id, scope);
      setWorkspace(null);
      setDoc(emptyDocument());
      setPending(null);
      setDirty(false);
      setDeleteOpen(false);
      setShareOpen(false);
      setNotice(
        ar
          ? "حُذفت مساحة التدريب ومسودتها المحلية."
          : "Workspace and device draft deleted.",
      );
    } catch (e) {
      setNotice(errorMessage(e));
    } finally {
      gate.current = false;
      setBusy(false);
    }
  };
  const mission = MISSIONS.find((m) => m.id === doc.mission) ?? MISSIONS[0];
  const questions = interviewQuestions(job);
  const current = questions[question];
  const steps = preparationPlan(job, skills);
  const done = steps.filter((s) => doc.checks.includes(s.id)).length;
  const share = async () => {
    if (!workspace || dirty || gate.current) return;
    gate.current = true;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("share_preparation_practice", {
        p_workspace: workspace.id,
        p_version: workspace.version,
        p_field: field,
        p_title: `${ar ? "محاكاة مهنية" : "Practice simulation"}: ${say(mission.title, ar)}`,
      });
      if (error) throw error;
      setShareOpen(false);
      setNotice(
        ar
          ? "نسخة المهمة موجودة بالملف المهني؛ تكرار الإضافة لا يغيّر النسخة السابقة. إجابات المقابلة بقيت خاصة."
          : "Practice snapshot is in your professional record. Repeating this action keeps the original snapshot. Interview answers remain private.",
      );
    } catch (e) {
      setNotice(errorMessage(e));
    } finally {
      gate.current = false;
      setBusy(false);
    }
  };
  const check = (text: string, selected: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: busy || !!pending }}
      disabled={busy || !!pending}
      onPress={onPress}
      style={[s.check, selected && s.checked]}
    >
      <Ionicons
        name={selected ? "checkmark-circle" : "ellipse-outline"}
        size={23}
        color={Colors.accentText}
      />
      <AppText style={{ flex: 1 }}>{text}</AppText>
    </Pressable>
  );
  if (!candidate)
    return (
      <CareerPage title={ar ? "مساحة الاستعداد" : "Preparation studio"}>
        <AppText>
          {ar
            ? "هذه المساحة مخصصة لحساب الباحث عن عمل."
            : "This studio is available to candidate accounts."}
        </AppText>
      </CareerPage>
    );
  if (!valid)
    return (
      <CareerPage title="BMOX">
        <AppText>
          {ar ? "رابط الفرصة غير صالح." : "Invalid opportunity link."}
        </AppText>
      </CareerPage>
    );
  return (
    <CareerPage
      title={ar ? "خطوتك التالية، بوضوح." : "Make your next move count."}
    >
      <View style={s.hero}>
        <AppText variant="eyebrow" style={{ color: "#DDEAAD" }}>
          BMOX / PREPARATION STUDIO
        </AppText>
        <AppText variant="h1" style={{ color: "#fff" }}>
          {job
            ? ar
              ? job.titleAr || job.title
              : job.title
            : ar
              ? "من الطموح إلى مثال عملي."
              : "Turn ambition into evidence."}
        </AppText>
        <AppText style={{ color: "#D3DCC9" }}>
          {ar
            ? "خطط. جرّب. تدرّب. إجاباتك خاصة بحسابك."
            : "Plan. Practise. Rehearse. Your answers stay private."}
        </AppText>
        <View style={s.stats}>
          <AppText style={{ color: "#DDEAAD" }}>
            {done}/{steps.length}{" "}
            {ar ? "خطوات أنجزتها بنفسك" : "self-marked steps complete"}
          </AppText>
          <AppText style={{ color: "#D3DCC9" }}>
            {ar
              ? "ليست نسبة قبول أو تقييم كفاءة"
              : "Not an acceptance probability or competence score"}
          </AppText>
        </View>
      </View>
      {loading ? (
        <ActivityIndicator color={Colors.accentText} />
      ) : loadError ? (
        <CareerCard>
          <AppText>{loadError}</AppText>
          <AppButton
            label={ar ? "إعادة المحاولة" : "Retry"}
            onPress={() => setReload((x) => x + 1)}
          />
        </CareerCard>
      ) : (
        <>
          {query && !job ? (
            <CareerCard>
              <AppText>
                {ar
                  ? "الفرصة غير متاحة حاليًا. عملك المحفوظ موجود؛ الأسئلة العامة لا تمثل متطلباتها."
                  : "This opportunity is unavailable. Your saved work remains; general prompts do not represent its requirements."}
              </AppText>
            </CareerCard>
          ) : null}
          {pending ? (
            <CareerCard
              title={
                ar
                  ? "مسودة موجودة على هذا الجهاز"
                  : "A device draft is available"
              }
            >
              <AppText>
                {pending.version !== (workspace?.version ?? 0)
                  ? ar
                    ? "توجد نسخة أحدث بالحساب. استعادة المسودة تستبدل المحتوى في المحرر؛ راجع قبل الحفظ."
                    : "Your account has a different version. Restoring replaces the editor content; review before saving."
                  : ar
                    ? "استعد عملك غير المحفوظ أو استخدم نسخة الحساب."
                    : "Restore unsaved work or keep the account version."}
              </AppText>
              <AppButton
                label={ar ? "استعادة المسودة" : "Restore draft"}
                disabled={busy}
                onPress={() => {
                  change(pending.document);
                  setPending(null);
                }}
              />
              <AppButton
                label={ar ? "استخدام نسخة الحساب" : "Use account version"}
                variant="outline"
                onPress={() => {
                  if (user) clearDraft(user.id, scope);
                  setPending(null);
                }}
              />
            </CareerCard>
          ) : null}
          <View style={s.tabs}>
            {(["plan", "lab", "interview"] as const).map((t, i) => (
              <AppButton
                key={t}
                label={
                  (ar
                    ? ["الخطة", "المختبر", "المقابلة"]
                    : ["Plan", "Lab", "Interview"])[i]
                }
                variant={tab === t ? "primary" : "outline"}
                style={{ flexGrow: 1 }}
                onPress={() => setTab(t)}
              />
            ))}
          </View>
          <CareerCard>
            <View style={s.toolbar}>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">
                  {dirty
                    ? ar
                      ? "تغييرات لم تُحفظ في الحساب"
                      : "Unsaved account changes"
                    : ar
                      ? "نسخة الحساب جاهزة"
                      : "Account copy ready"}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {workspace
                    ? new Date(workspace.updated_at).toLocaleString(
                        ar ? "ar-JO" : "en-GB",
                      )
                    : ar
                      ? "احفظ لإنشاء مساحة خاصة"
                      : "Save to create your private workspace"}
                </AppText>
              </View>
              <AppButton
                label={
                  busy
                    ? ar
                      ? "جارٍ الحفظ…"
                      : "Working…"
                    : ar
                      ? "حفظ الآن"
                      : "Save now"
                }
                disabled={busy || !!pending}
                onPress={() => void save()}
              />
            </View>
            {notice ? (
              <AppText accessibilityLiveRegion="polite">{notice}</AppText>
            ) : null}
            <AppText variant="caption" tone="secondary">
              {ar
                ? "المسودة المحلية تخص هذا الجهاز. إذا ظهر تعارض، أعد فتح الصفحة لاستعادة المسودة ومراجعتها مع نسخة الحساب."
                : "Device drafts stay on this device. If a conflict occurs, reopen this page to restore and review the draft against the account version."}
            </AppText>
          </CareerCard>
          {tab === "plan" ? (
            <>
              {steps.map((step, i) => (
                <CareerCard key={step.id}>
                  {check(
                    `${String(i + 1).padStart(2, "0")} · ${say(step.title, ar)}`,
                    doc.checks.includes(step.id),
                    () => toggle("checks", step.id),
                  )}
                  <AppText tone="secondary">{say(step.detail, ar)}</AppText>
                  {step.id === "practice" || step.id === "interview" ? (
                    <AppButton
                      variant="outline"
                      label={ar ? "ابدأ التدريب" : "Start practising"}
                      onPress={() =>
                        setTab(step.id === "practice" ? "lab" : "interview")
                      }
                    />
                  ) : null}
                </CareerCard>
              ))}
              {job ? (
                <AppButton
                  label={
                    ar ? "العودة للفرصة والتقديم" : "Return to the opportunity"
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/job/[id]",
                      params: { id: job.id },
                    })
                  }
                />
              ) : null}
            </>
          ) : null}
          {tab === "lab" ? (
            <>
              <CareerCard
                title={ar ? "مختبر المهام العملية" : "Practical task lab"}
              >
                <AppText tone="secondary">
                  {ar
                    ? "أربع مهام تعليمية: مهمة مشتركة لكل المجالات وثلاث للمحاسبة والتسويق والتعليم. سيناريوهات افتراضية، وليست خبرة عمل أو شهادة معتمدة."
                    : "Four learning missions: one cross-discipline task plus accounting, marketing and teaching. Fictional scenarios, not employment experience or accredited credentials."}
                </AppText>
                <View style={s.tabs}>
                  {MISSIONS.map((m) => (
                    <AppButton
                      key={m.id}
                      disabled={busy || !!pending}
                      label={say(m.title, ar)}
                      variant={mission.id === m.id ? "primary" : "outline"}
                      onPress={() => {
                        change(switchMission(doc, m.id));
                        setShareOpen(false);
                      }}
                    />
                  ))}
                </View>
              </CareerCard>
              <CareerCard title={say(mission.title, ar)}>
                <AppText variant="caption" tone="accent">
                  {mission.minutes} {ar ? "دقيقة مقترحة" : "suggested minutes"}
                </AppText>
                <AppText>{say(mission.brief, ar)}</AppText>
                {mission.deliverables.map((d, i) => (
                  <AppText key={i}>
                    {i + 1}. {say(d, ar)}
                  </AppText>
                ))}
                <AppText variant="bodyStrong">
                  {ar ? "حلّك" : "Your solution"}
                </AppText>
                <TextInput
                  accessibilityLabel={ar ? "الحل العملي" : "Practice solution"}
                  editable={!busy && !pending}
                  multiline
                  maxLength={8000}
                  style={[careerStyles.input, s.editor, ar && s.rtl]}
                  value={doc.solution}
                  onChangeText={(solution) => change({ ...doc, solution })}
                />
                <AppText variant="caption" tone="secondary">
                  {doc.solution.length}/8000
                </AppText>
              </CareerCard>
              <CareerCard
                title={
                  ar
                    ? "مراجعة ذاتية بمعايير معلنة"
                    : "Self-review with explicit criteria"
                }
              >
                <AppText tone="secondary">
                  {ar
                    ? "علّم فقط ما تحققت منه. لا يوجد تقييم آلي أو اعتماد مهني."
                    : "Mark only what you have checked. This is not automated grading or professional verification."}
                </AppText>
                {mission.rubric.map((r, i) => (
                  <View key={i}>
                    {check(say(r, ar), doc.review.includes(String(i)), () =>
                      toggle("review", String(i)),
                    )}
                  </View>
                ))}
                <AppButton
                  label={
                    ar ? "معاينة الإضافة لملفي" : "Preview profile addition"
                  }
                  variant="outline"
                  disabled={
                    busy ||
                    !!pending ||
                    dirty ||
                    !workspace ||
                    doc.solution.trim().length < 40
                  }
                  onPress={() => setShareOpen(true)}
                />
              </CareerCard>
              {shareOpen ? (
                <CareerCard
                  title={ar ? "ما الذي سيظهر؟" : "What will be shared?"}
                >
                  <AppText>
                    {ar
                      ? "أول 2000 حرف من الحل كسجل «محاكاة تمت مراجعتها ذاتيًا». قد يراه أصحاب العمل الذين قدّمت لهم، ويمكنك إضافته لاحقًا لرابطك العام. الإجابات والملاحظات الخاصة لا تُضاف."
                      : "The first 2,000 solution characters as a self-reviewed simulation record. Employers you applied to may see it; you can later include it in your public portfolio. Private interview answers and reflections are excluded."}
                  </AppText>
                  <AppText>{doc.solution.slice(0, 2000)}</AppText>
                  <View style={s.tabs}>
                    {CAREER_FIELDS.map((f) => (
                      <AppButton
                        key={f.slug}
                        label={ar ? f.nameAr : f.name}
                        variant={field === f.slug ? "primary" : "outline"}
                        onPress={() => setField(f.slug)}
                      />
                    ))}
                  </View>
                  <AppButton
                    disabled={busy || dirty || !!pending}
                    label={
                      ar ? "أوافق، أضف النسخة" : "Confirm profile addition"
                    }
                    onPress={() => void share()}
                  />
                  <AppButton
                    variant="ghost"
                    label={ar ? "إلغاء" : "Cancel"}
                    onPress={() => setShareOpen(false)}
                  />
                </CareerCard>
              ) : null}
            </>
          ) : null}
          {tab === "interview" ? (
            <>
              <CareerCard
                title={ar ? "غرفة تدريب خاصة" : "Your private rehearsal room"}
              >
                <AppText tone="secondary">
                  {ar
                    ? "أسئلة إرشادية من سياق الوظيفة، وليست محاورًا بالذكاء الاصطناعي. تدرّب بصوتك ثم اكتب النقاط المهمة؛ لا نسجّل صوتًا ولا نرسل الإجابات للشركة."
                    : "Guided questions based on role context, not an AI interviewer. Rehearse aloud and write your key points; no audio is recorded and answers are not sent to employers."}
                </AppText>
                <AppText variant="eyebrow">
                  {question + 1} / {questions.length}
                </AppText>
                <AppText variant="h2">{say(current.text, ar)}</AppText>
                <AppText tone="secondary">{say(current.hint, ar)}</AppText>
                <TextInput
                  accessibilityLabel={
                    ar ? "إجابة المقابلة" : "Interview answer"
                  }
                  multiline
                  editable={!busy && !pending}
                  maxLength={8000}
                  style={[careerStyles.input, s.editor, ar && s.rtl]}
                  value={doc.answers[current.id] ?? ""}
                  onChangeText={(answer) =>
                    change({
                      ...doc,
                      answers: { ...doc.answers, [current.id]: answer },
                    })
                  }
                />
                <View style={s.tabs}>
                  <AppButton
                    variant="outline"
                    disabled={question === 0}
                    label={ar ? "السابق" : "Previous"}
                    onPress={() => setQuestion((x) => x - 1)}
                  />
                  <AppButton
                    disabled={question === questions.length - 1}
                    label={ar ? "التالي" : "Next"}
                    onPress={() => setQuestion((x) => x + 1)}
                  />
                </View>
              </CareerCard>
              <CareerCard
                title={
                  ar
                    ? "ماذا ستحسّن في المحاولة القادمة؟"
                    : "What will you improve next time?"
                }
              >
                <AppText>
                  {ar
                    ? "هل أجبت السؤال مباشرة؟ هل شرحت دورك؟ هل النتيجة حقيقية؟ ما الذي بقي مبهمًا؟"
                    : "Did you answer directly? Explain your own contribution? Use a real result? What remains unclear?"}
                </AppText>
                <TextInput
                  accessibilityLabel={
                    ar ? "ملاحظات خاصة" : "Private reflection"
                  }
                  multiline
                  editable={!busy && !pending}
                  maxLength={8000}
                  style={[careerStyles.input, s.editor, ar && s.rtl]}
                  value={doc.reflection}
                  onChangeText={(reflection) => change({ ...doc, reflection })}
                />
              </CareerCard>
            </>
          ) : null}
          <CareerCard>
            <AppButton
              disabled={busy}
              label={
                ar
                  ? "حذف بيانات التدريب لهذه المساحة"
                  : "Delete this workspace’s practice data"
              }
              variant="ghost"
              onPress={() => setDeleteOpen(true)}
            />
            {deleteOpen ? (
              <>
                <AppText>
                  {ar
                    ? "سيُحذف الحل وإجابات المقابلة والمسودة المحلية لهذه المساحة. السجلات التي أضفتها للملف المهني تُحذف من هناك بشكل منفصل."
                    : "This deletes this workspace’s solutions, interview answers and device draft. Previously shared professional records must be removed separately from your profile."}
                </AppText>
                <AppButton
                  disabled={busy}
                  label={ar ? "تأكيد الحذف" : "Confirm deletion"}
                  onPress={() => void remove()}
                />
                <AppButton
                  label={ar ? "إلغاء" : "Cancel"}
                  variant="outline"
                  onPress={() => setDeleteOpen(false)}
                />
              </>
            ) : null}
          </CareerCard>
        </>
      )}
    </CareerPage>
  );
}
const useS = createThemedStyles(Colors => ({
  hero: { padding: 26, gap: 16, borderRadius: 26, backgroundColor: "#132F35" },
  stats: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#3A4A66",
    paddingTop: 16,
  },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  toolbar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    alignItems: "center",
  },
  check: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 14,
    minHeight: 52,
  },
  checked: { backgroundColor: Colors.surfaceMuted },
  editor: { minHeight: 190, textAlignVertical: "top", lineHeight: 24 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
}));

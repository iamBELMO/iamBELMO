import { supabase } from "@/lib/supabase";
import { normalizeSearch } from "@/lib/search";
import type { Job } from "@/types";
import type { CareerPreferences } from "@/lib/careerPlatform";

export const PATHS = [
  ["general", "All experience levels", "جميع مستويات الخبرة"],
  ["university_training", "University training", "تدريب جامعي"],
  ["paid_training", "Paid training", "تدريب مدفوع"],
  ["graduate", "New graduates", "حديثو التخرج"],
  ["student", "Student opportunities", "فرص للطلاب"],
] as const;
export type OpportunityPath = (typeof PATHS)[number][0];
export type ProfessionalEntry = {
  id: string;
  user_id: string;
  field_slug: string;
  kind: string;
  title: string;
  organization: string;
  description: string;
  evidence_url: string | null;
  created_at: string;
};
export type Portfolio = {
  name: string;
  headline: string;
  bio: string;
  education: string;
  skills: string[];
  entries: { title: string; organization: string; description: string }[];
};
export type DeliveryPreferences = {
  user_id?: string;
  jobs: boolean;
  applications: boolean;
  messages: boolean;
  email_mode: "off" | "instant" | "daily";
};
export const DEFAULT_DELIVERY: DeliveryPreferences = {
  jobs: true,
  applications: true,
  messages: true,
  email_mode: "off",
};
export const STAGES: Record<string, [string, string]> = {
  submitted: ["Submitted", "تم الإرسال"],
  reviewing: ["In review", "قيد المراجعة"],
  shortlisted: ["Shortlisted", "القائمة المختصرة"],
  interview: ["Interview", "مقابلة"],
  offer: ["Offer", "عرض عمل"],
  hired: ["Hired", "تم التوظيف"],
  rejected: ["Not selected", "لم يتم الاختيار"],
  withdrawn: ["Withdrawn", "تم السحب"],
};
export async function entries(userId: string) {
  const { data, error } = await supabase
    .from("professional_entries")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ProfessionalEntry[];
}
export async function saveEntry(
  input: Omit<ProfessionalEntry, "id" | "created_at">,
) {
  const { error } = await supabase.from("professional_entries").insert(input);
  if (error) throw error;
}
export async function removeEntry(id: string) {
  const { error } = await supabase
    .from("professional_entries")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
export async function deliverySettings(userId: string) {
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data ?? DEFAULT_DELIVERY) as DeliveryPreferences;
}
export async function saveDelivery(userId: string, pref: DeliveryPreferences) {
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({ ...pref, user_id: userId });
  if (error) throw error;
}
export function explainMatch(
  job: Job,
  prefs: CareerPreferences,
  skills: string[],
  ar = false,
) {
  const lines: string[] = [];
  if (job.specializationSlug && prefs.specialization_slugs.length)
    lines.push(
      prefs.specialization_slugs.includes(job.specializationSlug)
        ? ar
          ? "التخصص ضمن اختياراتك"
          : "Discipline matches your preferences"
        : ar
          ? "تخصص مختلف عن اختياراتك؛ راجع المتطلبات"
          : "Different discipline; review the requirements",
    );
  else
    lines.push(
      ar
        ? "حدد تخصصك لتحسين الاقتراحات"
        : "Choose your discipline for more useful suggestions",
    );
  if (job.workMode === "Remote")
    lines.push(ar ? "الفرصة عن بُعد" : "Remote opportunity");
  else if (job.locationSlug && prefs.location_slug)
    lines.push(
      job.locationSlug === prefs.location_slug
        ? ar
          ? "الفرصة في مدينتك المختارة"
          : "In your selected city"
        : ar
          ? "مدينة أخرى؛ راجع ترتيبات التنقل"
          : "Another city; check travel arrangements",
    );
  const known = new Set(skills.map(normalizeSearch));
  const missing = job.skills.filter((s) => !known.has(normalizeSearch(s)));
  if (job.skills.length)
    lines.push(
      missing.length
        ? (ar ? "مهارات غير مذكورة بملفك: " : "Not listed on your profile: ") +
            missing.join("، ")
        : ar
          ? "المهارات المنشورة مذكورة بملفك"
          : "Published skills are listed on your profile",
    );
  else
    lines.push(
      ar
        ? "لم تحدد الشركة قائمة مهارات للمقارنة"
        : "The company has not listed skills to compare",
    );
  return lines;
}
export function draftKey(userId: string, jobId: string) {
  return `bmox:application-draft:${userId}:${jobId}`;
}
export function readDraft(userId: string, jobId: string) {
  try {
    return globalThis.localStorage?.getItem(draftKey(userId, jobId)) ?? "";
  } catch {
    return "";
  }
}
export function writeDraft(userId: string, jobId: string, value: string) {
  try {
    if (value)
      globalThis.localStorage?.setItem(
        draftKey(userId, jobId),
        value.slice(0, 3000),
      );
    else globalThis.localStorage?.removeItem(draftKey(userId, jobId));
    return true;
  } catch {
    return false;
  }
}
export function safeWebUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}
export function escapeHtml(value: unknown) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
export function resumeHtml(p: Portfolio, ar: boolean) {
  const e = escapeHtml;
  return `<!doctype html><html lang="${ar ? "ar" : "en"}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${e(p.name)} · BMOX</title><style>@page{size:A4;margin:18mm}body{font:14px/1.7 Arial,sans-serif;color:#142f2b;max-width:800px;margin:24px auto;padding:20px}h1{font-size:30px;margin:0}h2{font-size:17px;border-bottom:1px solid #ccc;padding-bottom:6px;margin-top:24px}article{break-inside:avoid;margin:16px 0}p{white-space:pre-wrap;overflow-wrap:anywhere}header{border-bottom:3px solid #14634e;padding-bottom:16px}.brand{font-size:11px;color:#687a73}</style></head><body><header><span class="brand">BMOX</span><h1>${e(p.name)}</h1><p>${e(p.headline)}</p></header>${p.bio ? `<h2>${ar ? "نبذة" : "Profile"}</h2><p>${e(p.bio)}</p>` : ""}${p.education ? `<h2>${ar ? "التعليم" : "Education"}</h2><p>${e(p.education)}</p>` : ""}${p.skills.length ? `<h2>${ar ? "المهارات" : "Skills"}</h2><p>${p.skills.map(e).join(" · ")}</p>` : ""}${p.entries.length ? `<h2>${ar ? "الخبرة والأعمال" : "Experience & work"}</h2>${p.entries.map((x) => `<article><strong>${e(x.title)}</strong><div>${e(x.organization)}</div><p>${e(x.description)}</p></article>`).join("")}` : ""}</body></html>`;
}

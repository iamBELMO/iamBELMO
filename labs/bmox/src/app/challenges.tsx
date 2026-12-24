import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { CareerPage, CareerCard, useCareerStyles } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField, OptionChip } from '@/components/PlatformUi';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';
import { safeWebUrl } from '@/lib/workspace';
import { CAREER_FIELDS } from '@/data/platform';
type Challenge = { id: string; company_id: string; title: string; brief: string; field_slug: string; minutes: number; closes_at: string; status: string; rights: string };
type Submission = { id: string; challenge_id: string; summary: string; evidence_url: string; user_id: string };
export default function Challenges() {
  const careerStyles = useCareerStyles();

  const { user, companyWorkspace } = useAuth(); const { language } = usePreferences(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const fieldLabel = (slug: string) => { const f = CAREER_FIELDS.find(f => f.slug === slug); return f ? (ar ? f.nameAr : f.name) : slug; };
  const manager = !!companyWorkspace && companyWorkspace.role !== 'viewer';
  const [rows, setRows] = useState<Challenge[]>([]); const [fields, setFields] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [field, setField] = useState(''); const [filter, setFilter] = useState('');
  const [title, setTitle] = useState(''); const [brief, setBrief] = useState(''); const [minutes, setMinutes] = useState('30');
  const [selected, setSelected] = useState(''); const [summary, setSummary] = useState(''); const [url, setUrl] = useState('');
  const [page, setPage] = useState(0); const [reload, setReload] = useState(0); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { let active = true;
    void supabase.from('career_fields').select('slug').order('slug').then(({ data }) => { if (active) setFields((data ?? []).map(r => r.slug)); });
    return () => { active = false; };
  }, []);
  useEffect(() => { let active = true; setRows([]); setSubmissions([]);
    let query = supabase.from('career_challenges').select('*').order('created_at', { ascending: false }).order('id').range(page * 20, page * 20 + 19);
    if (filter) query = query.eq('field_slug', filter);
    void query.then(async ({ data, error: caught }) => {
      if (!active) return;
      if (caught) { setError(errorMessage(caught)); return; } setRows(data ?? []);
      if (data?.length) { const s = await supabase.from('challenge_submissions').select('id,challenge_id,summary,evidence_url,user_id').in('challenge_id', data.map(r => r.id)); if (active) { if (s.error) setError(errorMessage(s.error)); else setSubmissions(s.data ?? []); } }
    }); return () => { active = false; };
  }, [filter, page, reload, user?.id]);
  async function create() {
    if (!companyWorkspace || busy) return; setBusy(true); setError('');
    const { error: caught } = await supabase.from('career_challenges').insert({ company_id: companyWorkspace.id, title: title.trim(), brief: brief.trim(), field_slug: field, minutes: Number(minutes), closes_at: new Date(Date.now() + 14 * 86400000).toISOString() });
    if (caught) setError(errorMessage(caught)); else { setTitle(''); setBrief(''); setReload(v => v + 1); } setBusy(false);
  }
  async function submit() {
    if (!user || busy || !safeWebUrl(url)) return; setBusy(true); setError('');
    const { error: caught } = await supabase.from('challenge_submissions').insert({ challenge_id: selected, user_id: user.id, summary: summary.trim(), evidence_url: url.trim() });
    if (caught) setError(errorMessage(caught)); else { setSelected(''); setSummary(''); setUrl(''); setReload(v => v + 1); } setBusy(false);
  }
  return <CareerPage title={t('Prove it with practice', 'أثبت مهارتك بالتطبيق')}>
    <CareerCard title={t('Small task. Real evidence.', 'مهمة صغيرة. دليل على مهارتك.')}><AppText>{t('Exercises take 10–120 minutes. You retain ownership; companies may evaluate your work, but cannot use it commercially without a separate agreement. Do not submit patient, client or confidential data.', 'تمارين من ١٠ إلى ١٢٠ دقيقة. تبقى ملكية العمل لك؛ يحق للشركة تقييمه فقط، والاستخدام التجاري يحتاج اتفاقًا منفصلًا. لا ترسل بيانات مرضى أو عملاء أو بيانات سرية.')}</AppText></CareerCard>
    {manager ? <CareerCard title={t('Create a practice brief', 'إنشاء تحدٍ مهني')}>
      <PlatformField label={t('Title', 'العنوان')} placeholder="" value={title} onChangeText={v => setTitle(v.slice(0, 160))} />
      <View style={careerStyles.row}>{fields.map(f => <OptionChip key={f} label={fieldLabel(f)} selected={field === f} onPress={() => setField(f)} />)}</View>
      <PlatformField label={t('Brief & evaluation criteria', 'المطلوب ومعايير التقييم')} placeholder="" multiline value={brief} onChangeText={v => setBrief(v.slice(0, 4000))} />
      <PlatformField label={t('Expected minutes (10–120)', 'الوقت المتوقع بالدقائق (١٠–١٢٠)')} placeholder="30" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />
      <AppText tone="secondary">{t('Open for 14 days. Use fictional practice scenarios, never unpaid production work.', 'مفتوح لمدة ١٤ يومًا. استخدم أمثلة تدريبية افتراضية، وليس عملًا تجاريًا غير مدفوع.')}</AppText>
      <AppButton label={t('Publish challenge', 'نشر التحدي')} disabled={busy || !field || title.trim().length < 5 || brief.trim().length < 30 || !Number.isInteger(Number(minutes)) || Number(minutes) < 10 || Number(minutes) > 120} onPress={() => void create()} />
    </CareerCard> : null}
    <View style={careerStyles.row}><OptionChip label={t('All disciplines', 'كل التخصصات')} selected={!filter} onPress={() => { setFilter(''); setPage(0); }} />{fields.map(f => <OptionChip key={f} label={fieldLabel(f)} selected={filter === f} onPress={() => { setFilter(f); setPage(0); }} />)}</View>
    {error ? <AppText accessibilityRole="alert">{error}</AppText> : null}
    {!rows.length ? <AppText>{t('No challenges on this page yet.', 'لا توجد تحديات في هذه الصفحة حاليًا.')}</AppText> : null}
    {rows.map(row => <CareerCard key={row.id} title={row.title}>
      <AppText tone="secondary">{fieldLabel(row.field_slug)} · {row.minutes} min · {new Date(row.closes_at).toLocaleDateString()}</AppText><AppText>{row.brief}</AppText>
      {submissions.filter(s => s.challenge_id === row.id).map(s => <CareerCard key={s.id} title={t('Submitted evidence', 'المشاركة')}><AppText>{s.summary}</AppText><AppButton label={t('Open evidence', 'فتح الدليل')} variant="outline" onPress={() => { const link = safeWebUrl(s.evidence_url); if (link) void Linking.openURL(link); }} /></CareerCard>)}
      {!manager && row.status === 'open' && new Date(row.closes_at).getTime() > Date.now() && !submissions.some(s => s.challenge_id === row.id && s.user_id === user?.id) ? <AppButton label={t('Prepare submission', 'تجهيز المشاركة')} variant="outline" onPress={() => { setSelected(row.id); setSummary(''); setUrl(''); }} /> : null}
      {selected === row.id ? <><PlatformField label={t('Your approach', 'منهجيتك')} placeholder="" multiline value={summary} onChangeText={v => setSummary(v.slice(0, 4000))} /><PlatformField label={t('Evidence link', 'رابط العمل')} placeholder="https://" value={url} onChangeText={setUrl} autoCapitalize="none" /><AppButton label={t('Submit to this company', 'إرسال لهذه الشركة')} disabled={busy || summary.trim().length < 20 || !safeWebUrl(url)} onPress={() => void submit()} /></> : null}
    </CareerCard>)}
    <View style={careerStyles.row}><AppButton label={t('Previous', 'السابق')} disabled={!page} variant="outline" onPress={() => setPage(p => p - 1)} /><AppButton label={t('Next', 'التالي')} disabled={rows.length < 20} variant="outline" onPress={() => setPage(p => p + 1)} /></View>
  </CareerPage>;
}

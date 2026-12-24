import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CareerPage, CareerCard, useCareerStyles } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField, OptionChip } from '@/components/PlatformUi';
import { AdminSecurity } from '@/components/AdminSecurity';
import { usePlatformRole } from '@/hooks/usePlatformRole';
import { usePreferences } from '@/providers/PreferencesProvider';
import { supabase } from '@/lib/supabase';
import { adminError } from '@/lib/platformAdmin';
import { errorMessage } from '@/lib/production';

type Insight = { as_of: string; applications_30d: number; interviewed_30d: number; complete_profiles: number; candidate_profiles: number; expired_jobs: number; recurring_errors: { message: string; occurrences: number }[]; underserved_tracks: { slug: string; opportunities: number }[] };
export default function ControlCenter() {
  const careerStyles = useCareerStyles();

  const { role, loading } = usePlatformRole();
  const { language } = usePreferences(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const [insight, setInsight] = useState<Insight | null>(null);
  const [key, setKey] = useState('announcement');
  const [revision, setRevision] = useState<number | null>(null);
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [url, setUrl] = useState('');
  const [reason, setReason] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const allowed = role === 'platform_owner' || role === 'platform_admin';
  useEffect(() => {
    let active = true; setRevision(null); setTitle(''); setBody(''); setUrl('');
    if (allowed) void Promise.all([supabase.rpc('platform_insights'), supabase.rpc('platform_content_editor', { p_key: key })]).then(([a, c]) => {
      if (!active) return;
      if (a.error || c.error) { setMessage(errorMessage(a.error || c.error)); return; }
      setInsight(a.data); setRevision(c.data.revision); setTitle(c.data.draft.title ?? ''); setBody(c.data.draft.body ?? ''); setUrl(c.data.draft.url ?? '');
    });
    return () => { active = false; };
  }, [allowed, key]);
  async function save(publish: boolean) {
    if (busy || revision === null) return;
    setBusy(true); setMessage('');
    const { data, error } = await supabase.rpc('platform_content_editor', { p_key: key, p_value: { title, body, url }, p_expected: revision, p_publish: publish, p_reason: reason });
    if (error) setMessage(adminError(error, ar) || errorMessage(error));
    else { setRevision(data.revision); setMessage(t(publish ? 'Published.' : 'Draft saved.', publish ? 'تم النشر.' : 'تم حفظ المسودة.')); }
    setBusy(false);
  }
  return <CareerPage title={t('Operations & publishing', 'العمليات والنشر')}>
    {loading ? <AppText>Loading…</AppText> : !allowed ? <AppText>{t('This area requires administrator access.', 'هذه الصفحة تحتاج صلاحية أدمن.')}</AppText> : <>
      <AdminSecurity />
      {insight ? <CareerCard title={t('Measured outcomes', 'نتائج قابلة للقياس')}>
        <AppText tone="secondary">{t('Updated', 'آخر تحديث')}: {new Date(insight.as_of).toLocaleString()}</AppText>
        <View style={careerStyles.row}>{[
          [t('Applications · 30 days', 'طلبات · ٣٠ يوم'), insight.applications_30d],
          [t('Reached interview · same cohort', 'وصلوا لمقابلة · نفس الطلبات'), insight.interviewed_30d],
          [t('Profiles at least 80% complete', 'ملفات مكتملة ٨٠٪ على الأقل'), `${insight.complete_profiles}/${insight.candidate_profiles}`],
          [t('Published but expired', 'فرص منشورة انتهت مدتها'), insight.expired_jobs],
        ].map(([label, value]) => <View key={label} style={{ minWidth: 190, flex: 1, gap: 8, padding: 14 }}><AppText variant="h1">{value}</AppText><AppText variant="caption">{label}</AppText></View>)}</View>
        <AppText variant="h3">{t('Disciplines needing opportunities', 'تخصصات تحتاج فرصًا')}</AppText>
        {insight.underserved_tracks.map(row => <AppText key={row.slug}>{row.slug} · {row.opportunities}</AppText>)}
        <AppText variant="h3">{t('Recurring errors · 7 days', 'أخطاء متكررة · ٧ أيام')}</AppText>
        {insight.recurring_errors.length ? insight.recurring_errors.map(row => <AppText key={row.message}>{row.occurrences} × {row.message}</AppText>) : <AppText>{t('No recorded errors.', 'لا توجد أخطاء مسجلة.')}</AppText>}
      </CareerCard> : null}
      <CareerCard title={t('Content desk', 'إدارة المحتوى')}>
        <View style={careerStyles.row}>{['announcement', 'services', 'faq'].map(item => <OptionChip key={item} label={item} selected={key === item} onPress={() => { if (!busy) setKey(item); }} />)}</View>
        <PlatformField label={t('Title', 'العنوان')} placeholder="" value={title} onChangeText={v => setTitle(v.slice(0, 160))} />
        <PlatformField label={t('Content', 'المحتوى')} placeholder="" multiline value={body} onChangeText={v => setBody(v.slice(0, 6000))} />
        <PlatformField label={t('HTTPS link (optional)', 'رابط HTTPS اختياري')} placeholder="https://" value={url} onChangeText={setUrl} autoCapitalize="none" />
        <CareerCard title={t('Preview', 'معاينة')}><AppText variant="h2">{title}</AppText><AppText>{body}</AppText><AppText>{url}</AppText></CareerCard>
        <PlatformField label={t('Change reason', 'سبب التعديل')} placeholder="" value={reason} onChangeText={setReason} />
        <View style={careerStyles.row}><AppButton label={t('Save draft', 'حفظ مسودة')} variant="outline" disabled={busy || revision === null || reason.trim().length < 5} onPress={() => void save(false)} /><AppButton label={t('Publish this preview', 'نشر هذه المعاينة')} disabled={busy || revision === null || reason.trim().length < 5} onPress={() => void save(true)} /></View>
      </CareerCard>
    </>}
    {message ? <AppText accessibilityRole="alert">{message}</AppText> : null}
  </CareerPage>;
}

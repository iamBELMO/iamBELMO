import { useEffect, useState } from 'react';
import { CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/providers/PreferencesProvider';
import { errorMessage } from '@/lib/production';
import { adminError } from '@/lib/platformAdmin';
type Row = { id: string; title: string; description: string; company: string; review_version: number; incomplete: boolean; possible_duplicate: boolean };
export function PublicationQueue() {
 const { language } = usePreferences(); const ar = language === 'ar';
 const [rows, setRows] = useState<Row[]>([]); const [attempt, setAttempt] = useState(0); const [selected, setSelected] = useState(''); const [reason, setReason] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
 useEffect(() => { let active = true; void supabase.rpc('platform_job_queue').then(({ data, error: caught }) => { if (active) { if (caught) setError(errorMessage(caught)); else setRows(data ?? []); } }); return () => { active = false; }; }, [attempt]);
 async function decide(row: Row, approve: boolean) { if (busy) return; setBusy(true); const { error: caught } = await supabase.rpc('platform_decide_job', { p_id: row.id, p_version: row.review_version, p_approve: approve, p_reason: reason });
 if (caught) setError(adminError(caught, ar) || errorMessage(caught)); else { setSelected(''); setReason(''); setAttempt(v => v + 1); } setBusy(false); }
 return <CareerCard title={ar ? 'فرص تنتظر النشر' : 'Publication review'}>
 <AppText tone="secondary">{ar ? 'أقدم ١٠٠ طلب نشر. راجع المحتوى قبل اعتماد الفرصة.' : 'Oldest 100 publication requests. Review the content before approval.'}</AppText>
 {!rows.length ? <AppText>{ar ? 'لا توجد فرص بانتظار المراجعة.' : 'No opportunities awaiting review.'}</AppText> : null}
 {rows.map(row => <CareerCard key={row.id} title={row.title}><AppText>{row.company}</AppText><AppText>{row.description}</AppText>
 {row.incomplete ? <AppText>{ar ? 'الوصف ناقص (أقل من ٨٠ حرفًا).' : 'Description incomplete (under 80 characters).'}</AppText> : null}
 {row.possible_duplicate ? <AppText>{ar ? 'يوجد إعلان آخر بنفس العنوان لهذه الشركة؛ راجعه.' : 'Another listing from this company has the same title. Review for duplication.'}</AppText> : null}
 <AppButton label={ar ? 'مراجعة القرار' : 'Review decision'} variant="outline" disabled={busy} onPress={() => { setSelected(row.id); setReason(''); }} />
 {selected === row.id ? <><PlatformField label={ar ? 'ملاحظات للشركة' : 'Review notes for the company'} placeholder="" value={reason} onChangeText={v => setReason(v.slice(0, 1000))} multiline /><AppButton label={ar ? 'اعتماد ونشر' : 'Approve & publish'} disabled={busy || row.incomplete || reason.trim().length < 5} onPress={() => void decide(row, true)} /><AppButton label={ar ? 'إرجاع مع ملاحظات' : 'Return with feedback'} variant="outline" disabled={busy || reason.trim().length < 5} onPress={() => void decide(row, false)} /></> : null}
 </CareerCard>)}{error ? <AppText>{error}</AppText> : null}
 <AppButton label={ar ? 'تحديث القائمة' : 'Refresh queue'} variant="outline" onPress={() => setAttempt(v => v + 1)} />
 </CareerCard>;
}

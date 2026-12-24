import { useState } from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/Buttons';
import { PlatformField, OptionChip } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { usePreferences } from '@/providers/PreferencesProvider';
import { supabase } from '@/lib/supabase';
import { adminError, type AdminUser } from '@/lib/platformAdmin';
import { errorMessage } from '@/lib/production';
export function AdminAccountTools({ user, owner, onChange }: { user: AdminUser; owner: boolean; onChange: () => void }) {
 const { language } = usePreferences(); const ar = language === 'ar'; const t = (en: string, arabic: string) => ar ? arabic : en;
 const labels: Record<string,string> = { none:t('No staff role','دون صلاحيات فريق'),platform_admin:t('Administrator','مدير المنصة'),moderator:t('Moderator','مشرف المحتوى'),verification_reviewer:t('Verification reviewer','مسؤول التوثيق'),support:t('Support','الدعم') };
 const [open, setOpen] = useState(false); const [role, setRole] = useState(user.staff_role ?? 'none');
 const [reason, setReason] = useState(''); const [days, setDays] = useState('7'); const [revision, setRevision] = useState<number | null>(null);
 const [details, setDetails] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
 async function load() { setOpen(true); setBusy(true); const { data, error: caught } = await supabase.rpc('platform_account_review', { p_user: user.id });
 if (caught) setError(errorMessage(caught)); else { setRevision(data.restriction?.revision ?? 0); setDetails([data.restriction?.reason, data.restriction?.until_at, data.appeal?.body, data.appeal?.reply].filter(Boolean).join('\n')); } setBusy(false); }
 async function act(kind: 'role' | 'restrict' | 'restore' | 'reply') {
  if (busy) return; setBusy(true); setError('');
  const { error: caught } = kind === 'role' ? await supabase.rpc('platform_assign_role', { p_user: user.id, p_role: role, p_expected: user.staff_role ?? 'none', p_reason: reason })
    : kind === 'reply' ? await supabase.rpc('platform_account_review', { p_user: user.id, p_reply: reason })
    : await supabase.rpc('platform_restrict_account', { p_user: user.id, p_days: kind === 'restore' ? 0 : Number(days), p_expected: revision, p_reason: reason });
  if (caught) setError(adminError(caught, ar) || errorMessage(caught)); else { setOpen(false); onChange(); } setBusy(false);
 }
 return <View style={{ gap: 12 }}><AppButton variant="outline" label={t('Account controls', 'إدارة الحساب')} onPress={() => void load()} disabled={busy} />
 {open ? <><AppText selectable>{details || t('No restriction or appeal.', 'لا يوجد تقييد أو اعتراض.')}</AppText>
 <PlatformField label={t('Reason / reply', 'السبب أو الرد')} placeholder="" multiline value={reason} onChangeText={v => setReason(v.slice(0, 1000))} />
 {owner ? <><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['none', 'platform_admin', 'moderator', 'verification_reviewer', 'support'] as const).map(r => <OptionChip key={r} label={labels[r]} selected={r === role} onPress={() => setRole(r)} />)}</View><AppButton label={t('Confirm staff role', 'تأكيد صلاحية الفريق')} disabled={busy || reason.trim().length < 5} onPress={() => void act('role')} /></> : null}
 {!user.staff_role ? <><PlatformField label={t('Restriction duration · days (1–90)', 'مدة التقييد · أيام (١–٩٠)')} placeholder="7" value={days} onChangeText={setDays} keyboardType="number-pad" /><AppButton variant="outline" label={t('Restrict account activity', 'تقييد نشاط الحساب')} disabled={busy || revision === null || reason.trim().length < 5 || !Number.isInteger(Number(days)) || Number(days) < 1 || Number(days) > 90} onPress={() => void act('restrict')} /><AppButton variant="outline" label={t('Restore account activity', 'استعادة نشاط الحساب')} disabled={busy || revision === null || reason.trim().length < 5} onPress={() => void act('restore')} /></> : null}
 <AppButton variant="outline" label={t('Reply to appeal', 'الرد على الاعتراض')} disabled={busy || reason.trim().length < 5} onPress={() => void act('reply')} />
 <AppButton variant="ghost" label={t('Cancel', 'إلغاء')} disabled={busy} onPress={() => setOpen(false)} /></> : null}
 {error ? <AppText accessibilityRole="alert">{error}</AppText> : null}</View>;
}

import { useEffect, useState } from 'react';
import { CareerPage, CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';
export default function AccountReview() {
 const { user } = useAuth(); const { language } = usePreferences(); const ar = language === 'ar';
 const [restriction, setRestriction] = useState<{ until_at: string; reason: string } | null>(null);
 const [body, setBody] = useState(''); const [reply, setReply] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
 useEffect(() => { let active = true; if (user) void Promise.all([supabase.from('account_restrictions').select('until_at,reason').eq('user_id', user.id).maybeSingle(), supabase.from('account_appeals').select('body,reply').eq('user_id', user.id).maybeSingle()]).then(([r, a]) => {
  if (!active) return; if (r.error || a.error) setError(errorMessage(r.error || a.error)); else { setRestriction(r.data); setBody(a.data?.body ?? ''); setReply(a.data?.reply ?? ''); }
 }); return () => { active = false; }; }, [user]);
 async function submit() { setBusy(true); const { error: caught } = await supabase.rpc('submit_account_appeal', { p_body: body }); setError(caught ? errorMessage(caught) : ar ? 'تم إرسال الاعتراض.' : 'Appeal submitted.'); setBusy(false); }
 return <CareerPage title={ar ? 'مراجعة الحساب' : 'Account review'}><CareerCard>
 <AppText selectable>{user?.email}</AppText>
 {restriction && new Date(restriction.until_at).getTime() > Date.now() ? <><AppText>{restriction.reason}</AppText><AppText>{new Date(restriction.until_at).toLocaleString()}</AppText><AppText>{ar ? 'يمكنك القراءة وتقديم اعتراض. النشر والرسائل والتعديلات موقوفة مؤقتًا.' : 'Reading and appeals remain available. Publishing, messaging and edits are temporarily paused.'}</AppText><PlatformField label={ar ? 'اعتراضك' : 'Your appeal'} placeholder="" multiline value={body} onChangeText={v => setBody(v.slice(0, 3000))} /><AppButton label={ar ? 'إرسال الاعتراض' : 'Submit appeal'} disabled={busy || body.trim().length < 10} onPress={() => void submit()} /></> : <AppText>{ar ? 'لا يوجد تقييد نشاط حالي.' : 'No current activity restriction.'}</AppText>}
 {reply ? <AppText>{reply}</AppText> : null}{error ? <AppText accessibilityRole="alert">{error}</AppText> : null}
 </CareerCard></CareerPage>;
}

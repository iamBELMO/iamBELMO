import { useEffect, useState } from 'react';
import { CareerCard, CareerPage } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { DateTimeField } from '@/components/DateTimeField';
import { CandidateAvailability } from '@/components/CandidateAvailability';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';
import { interviewICS } from '@/lib/calendar';
import { saveCalendar } from '@/lib/calendarFile';
type Interview = { id: string; title: string; company: string; starts_at: string; duration_minutes: number; location_text: string | null; status: string; can_manage: boolean; proposed_at: string | null; proposal_state: string | null; candidate_id: string };
type Slot = { id: string; starts_at: string; ends_at: string };
export default function Calendar() {
 const { user } = useAuth(); const { language } = usePreferences(); const ar = language === 'ar'; const t = (en: string, arabic: string) => ar ? arabic : en;
 const [rows, setRows] = useState<Interview[]>([]); const [slots, setSlots] = useState<Slot[]>([]); const [time, setTime] = useState(''); const [attempt, setAttempt] = useState(0); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
 useEffect(() => { let active = true; if (!user) return; void Promise.all([supabase.rpc('interview_calendar'),supabase.from('interview_availability').select('id,starts_at,ends_at').eq('user_id',user.id).gt('ends_at',new Date().toISOString()).order('starts_at').limit(50)]).then(([i,s]) => { if(active) { if(i.error||s.error)setError(errorMessage(i.error||s.error));else {setRows(i.data??[]);setSlots(s.data??[]);} } });return()=>{active=false;}; },[user,attempt]);
 async function act(fn: () => PromiseLike<{error: unknown}>) { if(busy)return;setBusy(true);setError('');try {const r=await fn();if(r.error)throw r.error;setAttempt(v=>v+1);}catch(e){setError(errorMessage(e));}finally{setBusy(false);} }
 const parsed = new Date(time); const valid = Number.isFinite(parsed.getTime()) && parsed.getTime()>Date.now();
 return <CareerPage title={t('Interview calendar','تقويم المقابلات')}>
 <CareerCard title={t('Your availability','أوقات تفرغك')}><AppText>{t('Times use your device timezone. Availability is shared only with hiring teams you applied to.','الأوقات حسب المنطقة الزمنية لجهازك. تظهر أوقات تفرغك فقط لفرق الشركات التي تقدمت لها.')}</AppText>
 <DateTimeField label={t('Date & time','التاريخ والوقت')} value={time} onChange={setTime} />
 <AppButton label={t('Add one-hour availability','إضافة ساعة تفرغ')} disabled={busy||!valid} onPress={()=>void act(()=>supabase.from('interview_availability').insert({user_id:user?.id,starts_at:parsed.toISOString(),ends_at:new Date(parsed.getTime()+3600000).toISOString()}))} />
 {slots.map(s=><CareerCard key={s.id}><AppText>{new Date(s.starts_at).toLocaleString()}</AppText><AppButton label={t('Remove','إزالة')} variant="outline" disabled={busy} onPress={()=>void act(()=>supabase.from('interview_availability').delete().eq('id',s.id))} /></CareerCard>)}
 </CareerCard>
 {!rows.length?<AppText>{t('No interviews scheduled yet.','لا توجد مقابلات بعد.')}</AppText>:null}
 {rows.map(i=><CareerCard key={i.id} title={i.title}><AppText>{i.company} · {new Date(i.starts_at).toLocaleString()} · {i.duration_minutes} min</AppText><AppText>{i.location_text}</AppText><AppText>{i.status}</AppText>
 {i.status==='scheduled'?<AppButton label={t('Add to my calendar','إضافة لتقويمي')} variant="outline" onPress={()=>void saveCalendar(interviewICS(i)).catch(e=>setError(errorMessage(e)))} />:null}
 {i.status==='scheduled'&&!i.can_manage?<AppButton label={t('Propose the time entered above','اقتراح الوقت المدخل أعلاه')} disabled={busy||!valid} onPress={()=>void act(()=>supabase.rpc('propose_interview_time',{p_id:i.id,p_time:parsed.toISOString(),p_expected:i.starts_at}))} />:null}
 {i.can_manage?<CandidateAvailability userId={i.candidate_id} ar={ar}/>:null}
 {i.proposed_at?<AppText>{t('Proposed','المقترح')}: {new Date(i.proposed_at).toLocaleString()} · {i.proposal_state}</AppText>:null}
 {i.can_manage&&i.proposal_state==='pending'?<><AppButton label={t('Accept proposal','قبول الاقتراح')} disabled={busy} onPress={()=>void act(()=>supabase.rpc('review_interview_time',{p_id:i.id,p_expected:i.proposed_at,p_accept:true}))}/><AppButton label={t('Decline proposal','رفض الاقتراح')} variant="outline" disabled={busy} onPress={()=>void act(()=>supabase.rpc('review_interview_time',{p_id:i.id,p_expected:i.proposed_at,p_accept:false}))}/></>:null}
 </CareerCard>)}{error?<AppText accessibilityRole="alert">{error}</AppText>:null}
 </CareerPage>;
}

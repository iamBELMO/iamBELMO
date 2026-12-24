import { useState } from 'react';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { CareerCard } from '@/components/CareerUi';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';
export function CandidateAvailability({ userId, ar }: { userId: string; ar: boolean }) {
 const [times,setTimes]=useState<string[]|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 async function load(){setBusy(true);const {data,error:caught}=await supabase.from('interview_availability').select('starts_at,ends_at').eq('user_id',userId).gt('ends_at',new Date().toISOString()).order('starts_at').limit(50);if(caught)setError(errorMessage(caught));else setTimes((data??[]).map(s=>`${new Date(s.starts_at).toLocaleString()} — ${new Date(s.ends_at).toLocaleTimeString()}`));setBusy(false);}
 return <CareerCard><AppButton label={ar?'عرض تفرغ المتقدم':'View candidate availability'} variant="outline" disabled={busy} onPress={()=>void load()}/>{times?.map(time=><AppText key={time}>{time}</AppText>)}{times?.length===0?<AppText>{ar?'لم يشارك أوقاتًا بعد.':'No shared times yet.'}</AppText>:null}{error?<AppText>{error}</AppText>:null}</CareerCard>;
}

import { useEffect, useState } from 'react';
import { CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/providers/PreferencesProvider';
import { errorMessage } from '@/lib/production';
import { adminError } from '@/lib/platformAdmin';
export function AdminAppeals() {
 const { language } = usePreferences(); const ar=language==='ar';
 const [rows,setRows]=useState<{user_id:string;body:string;email:string}[]>([]);const [attempt,setAttempt]=useState(0);const [reply,setReply]=useState('');const [selected,setSelected]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{let active=true;void supabase.rpc('platform_appeal_queue').then(({data,error:caught})=>{if(active){if(caught)setError(errorMessage(caught));else setRows(data??[]);}});return()=>{active=false;};},[attempt]);
 async function send(){if(busy)return;setBusy(true);const {error:caught}=await supabase.rpc('platform_account_review',{p_user:selected,p_reply:reply});if(caught)setError(adminError(caught,ar)||errorMessage(caught));else{setSelected('');setReply('');setAttempt(v=>v+1);}setBusy(false);}
 return <CareerCard title={ar?'اعتراضات تحتاج ردًا':'Appeals needing a response'}>{!rows.length?<AppText>{ar?'لا توجد اعتراضات مفتوحة.':'No open appeals.'}</AppText>:null}{rows.map(r=><CareerCard key={r.user_id} title={r.email}><AppText>{r.body}</AppText><AppButton label={ar?'الرد':'Respond'} variant="outline" disabled={busy} onPress={()=>{setSelected(r.user_id);setReply('');}}/>{selected===r.user_id?<><PlatformField label={ar?'الرد':'Response'} placeholder="" multiline value={reply} onChangeText={v=>setReply(v.slice(0,1000))}/><AppButton label={ar?'حفظ الرد':'Save response'} disabled={busy||reply.trim().length<5} onPress={()=>void send()}/></>:null}</CareerCard>)}{error?<AppText>{error}</AppText>:null}</CareerCard>;
}

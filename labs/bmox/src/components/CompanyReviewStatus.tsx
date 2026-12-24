import { useEffect, useState } from 'react';
import { CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/providers/PreferencesProvider';
import { errorMessage } from '@/lib/production';
export function CompanyReviewStatus({companyId}:{companyId:string}) {
 const {language}=usePreferences();const ar=language==='ar';
 const [rows,setRows]=useState<{id:string;title:string;description:string;review_note:string|null;review_state:string;review_version:number}[]>([]);const [attempt,setAttempt]=useState(0);const [selected,setSelected]=useState('');const [description,setDescription]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;void supabase.from('jobs').select('id,title,description,review_note,review_state,review_version').eq('company_id',companyId).neq('review_state','approved').order('created_at',{ascending:false}).limit(100).then(({data,error:caught})=>{if(active){if(caught)setError(errorMessage(caught));else setRows(data??[]);}});return()=>{active=false;};},[companyId,attempt]);
 async function submit(id:string,version:number){setBusy(true);const{error:caught}=await supabase.rpc('resubmit_opportunity',{p_id:id,p_version:version,p_description:description});if(caught)setError(errorMessage(caught));else{setSelected('');setAttempt(v=>v+1);}setBusy(false);}
 if(!rows.length&&!error)return null;
 return <CareerCard title={ar?'متابعة نشر الفرص':'Opportunity publication status'}>{rows.map(r=><CareerCard key={r.id} title={r.title}><AppText>{r.review_state==='returned'?(ar?'أُعيدت للتعديل':'Returned for revision'):(ar?'لم تُعتمد للنشر بعد':'Not yet approved for publication')}</AppText>{r.review_note?<AppText>{r.review_note}</AppText>:null}<AppButton label={ar?'تعديل وإرسال للمراجعة':'Revise & submit for review'} variant="outline" disabled={busy} onPress={()=>{setSelected(r.id);setDescription(r.description);}}/>{selected===r.id?<><PlatformField label={ar?'الوصف':'Description'} placeholder="" multiline value={description} onChangeText={v=>setDescription(v.slice(0,10000))}/><AppButton label={ar?'إرسال للمراجعة':'Submit for review'} disabled={busy||description.trim().length<80} onPress={()=>void submit(r.id,r.review_version)}/></>:null}</CareerCard>)}{error?<AppText>{error}</AppText>:null}</CareerCard>;
}

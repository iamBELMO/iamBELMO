// Operator-only tool. Never put SUPABASE_SERVICE_ROLE_KEY into EXPO_PUBLIC_*.
const {createClient}=require('@supabase/supabase-js');
(async()=>{
 const url=process.env.SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in this operator session.');
 const db=createClient(url,key,{auth:{persistSession:false}});
 const [action,id,...noteParts]=process.argv.slice(2);
 if(action==='list'){
 const {data,error}=await db.from('company_verification_requests').select('company_id,registration_reference,official_website,status,submitted_at').eq('status','pending');if(error)throw error;console.table(data);return;
 }
 if(!['approve','reject'].includes(action)||!id||noteParts.join(' ').length<5)throw new Error('Usage: node scripts/review-company.cjs list | approve/reject COMPANY_UUID Evidence review note');
 const {error}=await db.rpc('review_company_request',{p_company_id:id,p_approved:action==='approve',p_note:noteParts.join(' ')});if(error)throw error;console.log('Review recorded.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});

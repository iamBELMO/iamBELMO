const assert = require('node:assert/strict');
module.exports = async ({db,query,scalar,as,denied,ids,read}) => {
 await db.exec(`
 create or replace function auth.jwt() returns jsonb language sql stable as $$select jsonb_build_object('role',current_setting('request.role',true),'aal',coalesce(nullif(current_setting('request.aal',true),''),'aal1'))$$;
 create table public.career_fields(slug text unique);
 create table public.specializations(id uuid primary key,slug text);
 alter table public.jobs add column specialization_id uuid;
 create table public.application_history(application_id uuid,stage public.application_stage);
 create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid,type text,title text,body text,data jsonb);
 create table public.application_interviews(id uuid primary key default gen_random_uuid(),application_id uuid references public.applications(id),starts_at timestamptz,duration_minutes integer,location_type text,location_text text,status text,candidate_response text);
 insert into public.career_fields values('healthcare');
 `);
 await db.exec(read('202610020001_control_center'));
 await as('authenticated',ids.owner,async()=>{
  await assert.rejects(()=>query("select platform_moderate_job($1,true,false,'active','MFA must be required')",[ids.job]),e=>e.code==='PT403');
  await assert.rejects(()=>query("select platform_set_staff($1,true,'none','MFA must be required')",[ids.candidate]),e=>e.code==='PT403');
  await assert.rejects(()=>query("select platform_review_company($1,true,'pending','MFA must be required')",[ids.company]),e=>e.code==='PT403');
  await denied(()=>query("select platform_assign_role($1,'support','none','Test least privilege')",[ids.candidate]));
  await query("select set_config('request.aal','aal2',false)");
  await query("select platform_assign_role($1,'support','none','Test least privilege')",[ids.candidate]);
  await query("select platform_content_editor('announcement','{\"title\":\"Hello\",\"body\":\"World\"}',0,false,'Save draft test')");
  assert.deepEqual(await scalar('select read_site_content()'),{});
  await query("select platform_content_editor('announcement',null,1,true,'Publish draft test')");
  await denied(()=>query("select platform_content_editor('announcement','{}',0,true,'Stale revision test')"));
  await denied(()=>query("select platform_content_editor('announcement','{\"url\":\"javascript:alert(1)\"}',2,true,'Unsafe URL test')"));
  await denied(()=>query("select platform_content_editor('announcement','{\"title\":{}}',2,true,'Invalid type test')"));
  const insights=await scalar('select platform_insights()'); assert.ok(insights.as_of);assert.equal(insights.applications_30d,0);
 });
 await as('anon',null,async()=>{assert.equal((await scalar('select read_site_content()')).announcement.title,'Hello');await denied(()=>query('select platform_insights()'));});
 await as('authenticated',ids.candidate,async()=>{
  await query("select platform_list('errors')");
  await denied(()=>query("select platform_list('users')"));
  await denied(()=>query("select platform_content_editor('announcement')"));
  await denied(()=>query("select platform_moderate_job($1,true,false,'active','No scope permission')",[ids.job]));
 });
 await as('authenticated',ids.owner,()=>query("select platform_assign_role($1,'none','support','Revoke support test')",[ids.candidate]));
 await as('authenticated',ids.manager,()=>query("insert into career_challenges(company_id,title,field_slug,brief,minutes,closes_at) values($1,'Healthcare scenario','healthcare','A fictional practice scenario with clear evaluation criteria.',30,now()+interval '14 days')",[ids.company]));
 const challenge=await scalar('select id from career_challenges');
 await as('authenticated',ids.candidate,async()=>{
  await query("insert into challenge_submissions(challenge_id,user_id,summary,evidence_url) values($1,$2,'This is the candidate approach to the fictional scenario.','https://example.test/evidence')",[challenge,ids.candidate]);
  await denied(()=>query("insert into challenge_submissions(challenge_id,user_id,summary,evidence_url) values($1,$2,'This is an impersonation attempt.','https://example.test/evidence')",[challenge,ids.spoof]));
 });
 await as('authenticated',ids.spoof,async()=>assert.equal(await scalar('select count(*) from challenge_submissions'),0));
 await as('authenticated',ids.manager,async()=>assert.equal(await scalar('select count(*) from challenge_submissions'),1));
 await db.exec(read('202610020002_account_review'));
 await as('authenticated',ids.owner,()=>query("select platform_restrict_account($1,7,'Restrict test account',0)",[ids.candidate]));
 await as('authenticated',ids.candidate,async()=>{
  await denied(()=>query("update profiles set full_name='Restricted edit' where id=$1",[ids.candidate]));
  await query("select submit_account_appeal('Please review this restriction.')");
 });
 await as('authenticated',ids.owner,async()=>{
  await query("select platform_account_review($1,'Review completed; activity restored.')",[ids.candidate]);
  await query("select platform_restrict_account($1,0,'Restore test account',1)",[ids.candidate]);
  await denied(()=>query("select platform_restrict_account($1,7,'Cannot restrict owner',0)",[ids.owner]));
 });
 await db.exec(read('202610020003_opportunity_review'));
 await query("update jobs set admin_hidden=false,status='draft',review_state='pending',description=repeat('A',100) where id=$1",[ids.job]);
 await as('authenticated',ids.manager,()=>query("update jobs set status='active' where id=$1",[ids.job]));
 assert.equal(await scalar('select status from jobs where id=$1',[ids.job]),'paused');
 await as('authenticated',ids.manager,()=>denied(()=>query("update jobs set review_state='approved' where id=$1",[ids.job])));
 const version=await scalar('select review_version from jobs where id=$1',[ids.job]);
 await as('authenticated',ids.owner,()=>query("select platform_decide_job($1,$2,true,'Reviewed test opportunity')",[ids.job,version]));
 assert.equal(await scalar('select status from jobs where id=$1',[ids.job]),'active');
 await db.exec(read('202610020004_interview_calendar'));
 const application=await scalar('insert into applications(job_id,candidate_id)values($1,$2)returning id',[ids.job,ids.candidate]);
 const interview=await scalar("insert into application_interviews(application_id,starts_at,duration_minutes,status,candidate_response)values($1,now()+interval '2 days',30,'scheduled','pending')returning id",[application]);
 const initial=await scalar('select starts_at from application_interviews where id=$1',[interview]);
 const proposal=new Date(Date.now()+3*86400000).toISOString();
 await as('authenticated',ids.spoof,()=>denied(()=>query('select propose_interview_time($1,$2,$3)',[interview,proposal,initial])));
 await as('authenticated',ids.candidate,()=>query('select propose_interview_time($1,$2,$3)',[interview,proposal,initial]));
 await as('authenticated',ids.manager,()=>query('select review_interview_time($1,$2,true)',[interview,proposal]));
 await as('authenticated',ids.spoof,async()=>assert.deepEqual(await scalar('select interview_calendar()'),[]));
 await as('authenticated',ids.candidate,async()=>{const list=await scalar('select interview_calendar()');assert.equal(list.length,1);assert.equal('notes' in list[0],false);});
 await query("update application_interviews set starts_at=now()+interval '1 hour' where id=$1",[interview]);
 await as('authenticated',ids.candidate,()=>denied(()=>query('select queue_interview_reminders()')));
 await as('service_role',null,async()=>{assert.equal(await scalar('select queue_interview_reminders()'),1);assert.equal(await scalar('select queue_interview_reminders()'),0);});
 console.log('PASS control center: exact migrations, AAL2 enforcement, scoped roles, optimistic content publication, unsafe URL rejection, private challenge evidence, activity restrictions/appeals, non-bypassable publication review, interview participant authorization.');
};

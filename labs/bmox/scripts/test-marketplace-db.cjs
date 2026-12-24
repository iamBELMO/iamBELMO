const assert=require('node:assert/strict');
module.exports=async({db,query,scalar,as,denied,ids,read})=>{
 await db.exec(`create schema storage; grant usage on schema storage to authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
 alter table storage.objects enable row level security;grant select,insert,update,delete on storage.objects to authenticated;`);
 await db.exec(read('202610020005_project_marketplace'));
 const project='15151515-0000-4000-8000-000000000001', order='15151515-0000-4000-8000-000000000002', message='15151515-0000-4000-8000-000000000003';
 const input={title:'مِشروع تعليمي أصيل',summary:'An original medical education simulator for students.',description:'An original project demonstrating a medical education scenario with documentation and limitations. Not for clinical use.',field_slug:'healthcare',kind:'education',tools:['simulation'],price:35.5,hours:42,deliverables:'Source, documentation and educational scenarios.',requirements:'A modern browser',support:'One setup session',license:'personal',demo_url:'https://example.test/demo',video_url:'',preview_paths:[],rights_confirmed:true};
 const save=(rev,data=input,action='save')=>scalar('select market_save_project($1,$2,$3,$4)',[project,rev,JSON.stringify(data),action]);
 await as('anon',null,()=>denied(()=>query('select market_catalog()')));
 await as('authenticated',ids.unconfirmed,()=>denied(()=>save(0)));
 let p=await as('authenticated',ids.manager,()=>save(0));assert.equal(p.status,'draft');
 await as('authenticated',ids.spoof,async()=>{assert.equal(await scalar('select market_get_project($1)',[project]),null);assert.equal((await scalar('select market_catalog()')).total,0);await denied(()=>save(1));await denied(()=>query('update market_projects set status=\'published\' where id=$1',[project]));});
 await as('authenticated',ids.manager,async()=>{
  await denied(()=>save(0));await denied(()=>save(1,{...input,demo_url:'javascript:alert(1)'}));await denied(()=>save(1,{...input,price:-1}));
  await query("select market_team_action($1,1,'invite','candidate@example.test','Educational scenario design')",[project]);
  await denied(()=>save(2,input,'submit'));
 });
 await as('authenticated',ids.spoof,()=>denied(()=>query("select market_team_action($1,2,'accept')",[project])));
 await as('authenticated',ids.candidate,()=>query("select market_team_action($1,2,'accept')",[project]));
 p=await as('authenticated',ids.manager,()=>save(2,input,'submit'));assert.equal(p.revision,3);
 await as('authenticated',ids.owner,async()=>{
  await query("select set_config('request.aal','aal1',false)");await denied(()=>query("select market_admin_action($1,3,'approve','Reviewed original project')",[project]));
  await query("select set_config('request.aal','aal2',false)");await query("select market_admin_action($1,3,'approve','Reviewed original project')",[project]);
 });
 await as('authenticated',ids.spoof,async()=>{
  const catalog=await scalar("select market_catalog('مشروع تعليمي')");assert.equal(catalog.total,1);assert.equal(catalog.items[0].review_note,'');assert.equal(catalog.items[0].team.length,1);
  assert.equal((await scalar("select market_catalog('%')")).total,0);
  assert.equal((await scalar("select market_catalog('','healthcare','education',30)")).total,0);
 });
 const request=()=>scalar("select market_request($1,$2,'custom','Please customize the educational scenarios.')",[order,project]);
 await as('authenticated',ids.manager,()=>denied(request));
 await as('authenticated',ids.candidate,()=>denied(request));
 await as('authenticated',ids.spoof,async()=>{assert.equal(await request(),order);assert.equal(await request(),order);await denied(()=>query("select market_request($1,$2,'ready','Changed request content')",[order,project]));});
 await as('authenticated',ids.candidate,()=>assertNull());
 async function assertNull(){assert.equal(await scalar('select market_order_detail($1)',[order]),null);await denied(()=>query('select market_order_action($1,1,\'cancel\')',[order]));}
 const action=(rev,a,data={})=>query('select market_order_action($1,$2,$3,$4)',[order,rev,a,JSON.stringify(data)]);
 await as('authenticated',ids.manager,()=>action(1,'quote',{price:40,days:3,revisions:1,note:'Customize three scenarios and provide documentation.'}));
 await as('authenticated',ids.spoof,async()=>{await denied(()=>action(1,'accept'));await action(2,'accept');});
 await as('authenticated',ids.manager,async()=>{await denied(()=>action(3,'complete'));await denied(()=>action(3,'quote',{price:400,days:3,revisions:1,note:'Unauthorized quote change after acceptance.'}));});
 const path=`${ids.manager}/${order}/delivery.zip`;
 await as('authenticated',ids.manager,()=>query("insert into storage.objects(bucket_id,name)values('market-deliveries',$1)",[path]));
 await as('authenticated',ids.spoof,async()=>{assert.equal(await scalar("select count(*) from storage.objects where name=$1",[path]),0);await denied(()=>query("insert into storage.objects(bucket_id,name)values('market-deliveries',$1)",[`${ids.manager}/${order}/other.zip`]));});
 await as('authenticated',ids.manager,async()=>{
  await denied(()=>action(3,'deliver',{note:'Attempt wrong file path',files:[{path:`${ids.candidate}/${order}/fake.zip`,name:'fake.zip'}]}));
  await action(3,'deliver',{note:'The agreed educational package is ready.',files:[{path,name:'project.zip'}]});
  assert.equal((await query("update storage.objects set name='evil' where name=$1 returning *",[path])).rows.length,0);
  assert.equal((await query('delete from storage.objects where name=$1 returning *',[path])).rows.length,0);
 });
 await as('authenticated',ids.spoof,async()=>{
  assert.equal(await scalar('select count(*) from storage.objects where name=$1',[path]),1);
  await query('select market_message($1,$2,$3)',[message,order,'Please clarify the setup instructions.']);
  await query('select market_message($1,$2,$3)',[message,order,'Please clarify the setup instructions.']);
  await denied(()=>query('select market_message($1,$2,$3)',[message,order,'Different content']));
  await action(4,'revise',{note:'Please add the promised setup instructions.'});
 });
 assert.equal(await scalar('select count(*) from market_messages where id=$1',[message]),1);
 await as('authenticated',ids.manager,()=>action(5,'deliver',{note:'Setup instructions are now included.',files:[{path,name:'project.zip'}]}));
 await as('authenticated',ids.spoof,async()=>{await denied(()=>action(6,'revise',{note:'Another revision beyond the allowance.'}));await action(6,'complete');await query('select market_review($1,5,$2)',[order,'The project matched the scope and included clear instructions.']);await denied(()=>query('select market_review($1,5,$2)',[order,'A second rating must not be accepted.']));});
 await as('authenticated',ids.candidate,async()=>{await denied(()=>query('select market_review($1,5,$2)',[order,'An unrelated account cannot review.']));assert.equal(await scalar('select count(*) from storage.objects where name=$1',[path]),0);});
 await as('authenticated',ids.manager,async()=>{p=await save(4,{...input,price:80});assert.equal(p.status,'draft');await denied(()=>save(p.revision,input,'submit'));});
 const detail=await as('authenticated',ids.spoof,()=>scalar('select market_order_detail($1)',[order]));assert.equal(detail.snapshot.price,35.5);assert.equal(detail.quote.price,40);
 await as('authenticated',ids.owner,async()=>{await query("select market_admin_action($1,$2,'hide','Project ownership under review')",[project,p.revision]);});
 await as('authenticated',ids.manager,()=>denied(()=>save(p.revision+1)));
 await as('authenticated',ids.owner,()=>query("select market_admin_action($1,$2,'release','Ownership question resolved')",[project,p.revision+1]));
 assert.equal(await scalar('select status from market_projects where id=$1',[project]),'draft');
 await as('authenticated',ids.owner,()=>query("select platform_restrict_account($1,2,'Pause marketplace activity',0)",[ids.spoof]));
 await as('authenticated',ids.spoof,()=>denied(()=>query('select market_report($1,$2)',[project,'Restricted account must not submit'])));
 await as('authenticated',ids.owner,()=>query("select platform_restrict_account($1,0,'Restore marketplace activity',1)",[ids.spoof]));
 // Preview privacy, moderation queues and the dispute lifecycle use the same live schema.
 let rev=await scalar('select revision from market_projects where id=$1',[project]);
 const preview=`${ids.manager}/${project}/cover.png`;
 await as('authenticated',ids.manager,async()=>{
  await query("insert into storage.objects(bucket_id,name)values('market-previews',$1)",[preview]);
  p=await save(rev,{...input,preview_paths:[preview]});
 });
 await as('authenticated',ids.spoof,async()=>assert.equal(await scalar('select count(*) from storage.objects where name=$1',[preview]),0));
 await as('authenticated',ids.candidate,()=>query("select market_team_action($1,$2,'accept')",[project,p.revision]));
 p=await as('authenticated',ids.manager,()=>save(p.revision,input,'submit'));
 await as('authenticated',ids.owner,()=>query("select market_admin_action($1,$2,'approve','Original work and team checked')",[project,p.revision]));
 await as('authenticated',ids.spoof,async()=>{
  assert.equal(await scalar('select count(*) from storage.objects where name=$1',[preview]),1);
  await query("select market_report($1,'The preview license needs clarification.')",[project]);
  await denied(()=>query("select market_report($1,'Duplicate open report is not accepted.')",[project]));
  await denied(()=>query("select market_admin_queue('reports')"));
 });
 await as('authenticated',ids.manager,async()=>{assert.equal((await query("update storage.objects set name='replace' where name=$1 returning *",[preview])).rows.length,0);assert.equal((await query('delete from storage.objects where name=$1 returning *',[preview])).rows.length,0);});
 await as('authenticated',ids.owner,async()=>{
  const reports=await scalar("select market_admin_queue('reports')");assert.equal(reports.length,1);
  await query("select market_admin_action($1,1,'resolve_report','Ownership documentation reviewed')",[reports[0].id]);
  await denied(()=>query("select market_admin_action($1,1,'resolve_report','Stale decision must fail')",[reports[0].id]));
 });
 const dispute='15151515-0000-4000-8000-000000000020';
 await as('authenticated',ids.spoof,()=>query("select market_request($1,$2,'ready','Please deliver the ready project package.')",[dispute,project]));
 await as('authenticated',ids.manager,()=>query("select market_order_action($1,1,'quote',$2)",[dispute,JSON.stringify({price:35,days:2,revisions:0,note:'Deliver the ready source and documentation.'})]));
 await as('authenticated',ids.spoof,async()=>{await query("select market_order_action($1,2,'accept')",[dispute]);await query("select market_order_action($1,3,'dispute',$2)",[dispute,JSON.stringify({note:'The agreed delivery requirements need review.'})]);});
 await as('authenticated',ids.candidate,async()=>{assert.equal(await scalar('select market_order_detail($1)',[dispute]),null);await denied(()=>query("select market_admin_action($1,4,'resolve_cancel','Unauthorized review')",[dispute]));});
 await as('authenticated',ids.owner,async()=>{
  const disputed=await scalar('select market_order_detail($1)',[dispute]);assert.equal(disputed.status,'disputed');
  await denied(()=>query("select market_admin_action($1,4,'resolve_complete','Cannot complete without delivery')",[dispute]));
  await query("select market_admin_action($1,4,'resolve_cancel','Both parties agree to close this request')",[dispute]);
  assert.equal(await scalar('select market_order_detail($1)',[dispute]),null,'staff loses private conversation access when dispute closes');
  const metrics=await scalar('select market_admin_metrics()');assert.equal(metrics.completed,1);assert.equal(metrics.published,1);assert.equal(metrics.disputes,0);
  await query("select platform_assign_role($1,'support','none','Test market scope isolation')",[ids.candidate]);
 });
 await as('authenticated',ids.candidate,async()=>{await denied(()=>query('select market_admin_metrics()'));await denied(()=>query("select market_admin_queue('pending')"));});
 // Search is paginated on the server, beyond the first response page.
 await query("insert into market_projects(id,owner_id,title,field_slug,kind,price,hours,license,status) select gen_random_uuid(),$1,'Sample '||n,'healthcare','education',10,5,'personal','published' from generate_series(1,27)n",[ids.manager]);
 await as('authenticated',ids.spoof,async()=>{const first=await scalar('select market_catalog()');const second=await scalar("select market_catalog('','','',50000,'newest',1)");assert.equal(first.total,28);assert.equal(first.items.length,24);assert.equal(second.items.length,4);assert.equal(new Set([...first.items,...second.items].map(x=>x.id)).size,28);});
 console.log('PASS marketplace database: exact migration, private drafts/files/orders, team consent, AAL2 reviews, literal Arabic search, revision conflicts, idempotent requests/messages, immutable quotes, delivery/revision permissions, completed-request ratings and activity holds.');
};

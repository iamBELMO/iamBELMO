// Execute the exact migration in isolated PostgreSQL/WASM. No live accounts or emails are used.
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(`supabase/migrations/${name}.sql`, 'utf8');
const base = read('202608220001_initial_schema');
const auth = read('202608220002_auth_foundation');
const launch = read('202609070001_production_launch');
const career = read('202609180001_career_workspace');
const migration = read('202609290001_platform_admin');
function between(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `Missing SQL fixture: ${start}`);
  return source.slice(a, b);
}
const ids = Object.fromEntries(['owner', 'candidate', 'manager', 'unconfirmed', 'spoof', 'company', 'job', 'expired', 'draft', 'userReport', 'jobReport', 'replacement']
  .map((name, i) => [name, `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`]));

async function main() {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select jsonb_build_object('role',current_setting('request.role',true))$$;
      grant usage on schema auth, public to anon, authenticated, service_role;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, banned_until timestamptz, deleted_at timestamptz,
        created_at timestamptz not null default now(), raw_user_meta_data jsonb not null default '{}');
    `);
    // Use the actual base columns, constraints, account-creation logic and protection triggers.
    await db.exec(between(base, 'create type public.account_type', 'create table public.profiles'));
    await db.exec(between(base, 'create table public.profiles', 'create table public.skills'));
    await db.exec(between(base, 'create table public.jobs', 'create table public.job_skills'));
    await db.exec(between(base, 'create table public.applications', 'create table public.job_matches'));
    await db.exec(between(base, 'create or replace function public.set_updated_at()', 'create trigger profiles_set_updated_at'));
    await db.exec(between(auth, 'create or replace function public.handle_new_user()', 'create or replace function public.protect_user_managed_system_fields()'));
    await db.exec(between(auth, 'create or replace function public.protect_user_managed_system_fields()', 'drop policy if exists'));
    await db.exec(between(base, 'create trigger on_auth_user_created', 'create or replace function public.protect_candidate_scores()'));
    await db.exec(between(base, 'create trigger profiles_protect_account_type', 'create trigger candidate_skills_protect_verification'));
    await db.exec(`create trigger jobs_set_updated_at before update on public.jobs for each row execute function public.set_updated_at();
      create trigger companies_set_updated_at before update on public.companies for each row execute function public.set_updated_at();
      create table public.conversations(id uuid primary key);
      create function public.is_conversation_member(uuid) returns boolean language sql stable as $$select false$$;`);
    await db.exec(between(launch, 'create table if not exists public.user_reports', 'create table if not exists public.message_attachments'));
    await db.exec(between(launch, 'create table if not exists public.account_deletion_requests', '-- One safe public projection'));
    await db.exec(between(career, 'create table public.company_verification_requests', 'create table public.notification_preferences'));
    await db.exec(`alter table public.jobs enable row level security; alter table public.profiles enable row level security;
      alter table public.companies enable row level security; alter table public.user_reports enable row level security;
      alter table public.account_deletion_requests enable row level security;
      create policy own_profile on public.profiles for select to authenticated using(id=auth.uid());
      create policy own_profile_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
      create policy company_manager on public.companies for all to authenticated using(public.can_manage_company(id)) with check(public.can_manage_company(id));
      grant select on public.profiles, public.companies to authenticated;
      grant update(full_name,headline,bio,avatar_path,city,country_code,is_discoverable) on public.profiles to authenticated;
      grant insert,update,delete on public.companies,public.jobs to authenticated;
      grant select on public.jobs to authenticated;
      grant select,insert on public.user_reports to authenticated;
      grant select on public.account_deletion_requests to authenticated;`);
    await db.exec(between(base, 'create policy "Active jobs are readable"', 'create policy "Job skills follow job visibility"'));
    await db.exec(between(launch, 'drop policy if exists "Users read their reports"', 'drop policy if exists "Members read message attachments"'));
    await db.exec(between(launch, 'drop policy if exists "Users read their deletion request"', 'drop policy if exists "Users submit client errors"'));
    const query = (sql, params = []) => db.query(sql, params);
    const scalar = async (sql, params = []) => Object.values((await query(sql, params)).rows[0])[0];
    const denied = async fn => assert.rejects(fn);
    async function as(role, id, fn) {
      await db.exec(`set role ${role};`);
      await query("select set_config('request.uid',$1,false),set_config('request.role',$2,false)", [id || '', role]);
      try { return await fn(); } finally { await db.exec('reset role'); }
    }
    async function rejectedBootstrap() {
      await denied(() => db.exec(migration)); await db.exec('rollback');
      assert.equal(await scalar("select to_regclass('public.platform_staff')"), null, 'failed bootstrap must leave no partial admin schema');
    }
    await rejectedBootstrap();
    await query("insert into auth.users(id,email,raw_user_meta_data) values($1,'owner@example.invalid','{\"full_name\":\"Owner\"}')", [ids.owner]);
    await rejectedBootstrap();
    await query('update auth.users set email_confirmed_at=now() where id=$1', [ids.owner]);
    for (const [name, confirmed, account] of [['candidate', true, 'candidate'], ['manager', true, 'company'], ['unconfirmed', false, 'candidate'], ['spoof', true, 'admin']]) {
      await query('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)values($1,$2,case when $3 then now() else null end,$4::jsonb)',
        [ids[name], `${name}@example.test`, confirmed, JSON.stringify({ full_name: name, account_type: account, role: 'platform_owner', is_admin: true })]);
    }
    await db.exec(migration);
    assert.equal(await scalar('select role from public.platform_staff where user_id=$1', [ids.owner]), 'platform_owner');
    assert.equal(await scalar('select account_type from public.profiles where id=$1', [ids.owner]), 'candidate', 'admin must preserve candidate workflows');
    assert.equal(await scalar('select account_type from public.profiles where id=$1', [ids.spoof]), 'candidate', 'signup metadata cannot create legacy admins either');

    await query('insert into public.companies(id,created_by,name,slug)values($1,$2,\'Test Company\',\'test-company\')', [ids.company, ids.manager]);
    await query("insert into public.company_members values($1,$2,'owner',now())", [ids.company, ids.manager]);
    for (const [name, status, expires] of [['job', 'active', null], ['expired', 'active', '2020-01-01'], ['draft', 'draft', null]]) {
      await query("insert into public.jobs(id,company_id,created_by,title,status,work_mode,employment_type,expires_at)values($1,$2,$3,$4,$5,'remote','internship',$6)",
        [ids[name], ids.company, ids.manager, `Test ${name}`, status, expires]);
    }
    await as('authenticated', ids.manager, () => query("insert into public.company_verification_requests(company_id,submitted_by,registration_reference,official_website)values($1,$2,'TEST-REGISTRATION','https://example.test')", [ids.company, ids.manager]));
    await as('authenticated', ids.candidate, async () => {
      await query("insert into public.user_reports(id,reporter_id,reported_user_id,category,details)values($1,$2,$3,'spam','Test report')", [ids.userReport, ids.candidate, ids.manager]);
      await query("insert into public.opportunity_reports(id,user_id,job_id,reason)values($1,$2,$3,'Test opportunity report')", [ids.jobReport, ids.candidate, ids.job]);
      await denied(() => query("insert into public.user_reports(reporter_id,reported_user_id,category,status)values($1,$2,'spam','resolved')", [ids.candidate, ids.manager]));
      await denied(() => query("insert into public.opportunity_reports(user_id,job_id,reason,review_note)values($1,$2,'Fake report','Fake admin review')", [ids.candidate, ids.expired]));
    });
    await query("insert into public.account_deletion_requests(user_id)values($1)", [ids.candidate]);
    await query("insert into public.client_errors(route,message)values('/test','Test error')");
    const funcs = [
      ['platform_overview()', []], ["platform_list('users')", []], ['platform_set_staff($1,true,\'none\',\'Unauthorized\')', [ids.candidate]],
      ["platform_moderate_job($1,true,false,'active','Unauthorized')", [ids.job]], ["platform_review_company($1,true,'pending','Unauthorized')", [ids.company]],
      ["platform_review_report('user',$1,'resolved','open','Unauthorized')", [ids.userReport]],
      ["platform_review_deletion($1,'processing','requested','Unauthorized')", [ids.candidate]],
    ];
    for (const role of ['anon', 'authenticated']) {
      await as(role, role === 'authenticated' ? ids.spoof : null, async () => {
        for (const [call, args] of funcs) await denied(() => query(`select public.${call}`, args));
        for (const table of ['platform_staff', 'platform_audit_log']) await denied(() => query(`select * from public.${table}`));
        await denied(() => query("insert into public.platform_staff(user_id,role)values($1,'platform_owner')", [ids.spoof]));
      });
    }
    await as('authenticated', ids.spoof, async () => {
      assert.equal(await scalar('select public.current_platform_role()'), null);
      await denied(() => query('update public.profiles set account_type=\'admin\' where id=$1', [ids.spoof]));
    });
    // Even a legacy profile marked admin is not platform staff.
    await query("select set_config('request.role','service_role',false)");
    await query("update public.profiles set account_type='admin' where id=$1", [ids.spoof]);
    await as('authenticated', ids.spoof, () => denied(() => query('select public.platform_overview()')));
    await as('authenticated', ids.owner, async () => {
      assert.equal(await scalar('select public.current_platform_role()'), 'platform_owner');
      const stats = await scalar('select public.platform_overview()'); assert.equal(stats.users, 5); assert.equal(stats.open_reports, 2);
      for (const section of ['users','companies','jobs','reports','deletions','audit','errors']) {
        const page = await scalar('select public.platform_list($1)', [section]); assert.ok(page.items.length); assert.ok(page.total >= page.items.length);
      }
      const p1 = await scalar("select public.platform_list('users','',0,2)");
      const p2 = await scalar("select public.platform_list('users','',2,2)");
      assert.equal(p1.items.length, 2); assert.equal(p2.items.length, 2); assert.ok(p2.items.every(u => !p1.items.some(v => v.id === u.id)));
      assert.equal((await scalar("select public.platform_list('users','%@example',0,20)")).items.length, 0, 'search treats wildcard input literally');
      await denied(() => query("select public.platform_list('users','',-1,20)"));
      await denied(() => query("select public.platform_list('users','',0,1000)"));
      await denied(() => query("select public.platform_set_staff($1,true,'none','Trusted account')", [ids.unconfirmed]));
      await denied(() => query("select public.platform_set_staff($1,false,'platform_owner','Attempt owner removal')", [ids.owner]));
      await query("select public.platform_set_staff($1,true,'none','Trusted support administrator')", [ids.candidate]);
      await denied(() => query("select public.platform_set_staff($1,true,'none','Stale duplicate grant')", [ids.candidate]));
      for (const table of ['platform_staff','platform_audit_log']) await denied(() => query(`delete from public.${table}`));
      await denied(() => query("select public.record_platform_action('fake','staff',$1,'Forged audit','{}','{}')", [ids.spoof]));
    });
    await as('authenticated', ids.candidate, async () => {
      assert.equal(await scalar('select public.current_platform_role()'), 'platform_admin');
      await denied(() => query("select public.platform_set_staff($1,true,'none','Cannot promote others')", [ids.manager]));
      await denied(() => query("select public.platform_review_deletion($1,'processing','requested','Requires owner')", [ids.candidate]));
      // Invalid evidence rolls back both the verification and its audit write.
      const audits = await scalar("select (public.platform_list('audit')->>'total')::integer");
      await denied(() => query("select public.platform_review_company($1,true,'pending','x')", [ids.company]));
      assert.equal((await scalar("select public.platform_list('companies')")).items[0].verification_status, 'pending');
      assert.equal(await scalar("select (public.platform_list('audit')->>'total')::integer"), audits);
      await query("select public.platform_review_company($1,true,'pending','Registration and website manually checked')", [ids.company]);
      await denied(() => query("select public.platform_review_company($1,false,'pending','Stale verification decision')", [ids.company]));
      await query("select public.platform_moderate_job($1,true,false,'active','Misleading vacancy information')", [ids.job]);
    });
    assert.equal(await scalar('select verification_status from public.companies where id=$1', [ids.company]), 'verified');
    await as('authenticated', ids.manager, async () => {
      await query("update public.companies set verification_status='rejected' where id=$1", [ids.company]);
      assert.equal(await scalar('select verification_status from public.companies where id=$1', [ids.company]), 'verified');
      await query("update public.jobs set status='active',title='Updated title' where id=$1", [ids.job]);
      assert.equal(await scalar('select status from public.jobs where id=$1', [ids.job]), 'paused');
      await denied(() => query('update public.jobs set admin_hidden=false where id=$1', [ids.job]));
      await denied(() => query('delete from public.jobs where id=$1', [ids.job]));
      // Ordinary posting still works after narrowing moderation-column privileges.
      await query("insert into public.jobs(company_id,created_by,title,work_mode,employment_type,requirements)values($1,$2,'Normal new opportunity','remote','internship',array['Test requirement'])", [ids.company, ids.manager]);
      await denied(() => query("insert into public.jobs(company_id,created_by,title,work_mode,employment_type,admin_hidden)values($1,$2,'Forged hold','remote','internship',false)", [ids.company, ids.manager]));
      await denied(() => query("select public.review_company_request($1,true,'No service credential')", [ids.company]));
    });
    await as('authenticated', ids.spoof, async () => {
      assert.equal(await scalar('select count(*)::integer from public.jobs where id=$1', [ids.job]), 0, 'hidden jobs are absent from candidate search and application reads');
      assert.equal(await scalar('select count(*)::integer from public.jobs where id=$1', [ids.expired]), 1, 'other published jobs remain readable');
    });
    await as('authenticated', ids.candidate, async () => {
      await denied(() => query("select public.platform_moderate_job($1,false,false,'active','Stale release decision')", [ids.job]));
      await query("select public.platform_moderate_job($1,false,true,'paused','Vacancy information corrected')", [ids.job]);
      await query("select public.platform_moderate_job($1,true,false,'active','Expired vacancy reviewed')", [ids.expired]);
      await query("select public.platform_moderate_job($1,false,true,'paused','Release expired vacancy')", [ids.expired]);
      await query("select public.platform_moderate_job($1,true,false,'draft','Review draft before publishing')", [ids.draft]);
      await query("select public.platform_moderate_job($1,false,true,'paused','Draft review completed')", [ids.draft]);
      await query("select public.platform_review_report('user',$1,'resolved','open','Contacted the reported account')", [ids.userReport]);
      await query("select public.platform_review_report('opportunity',$1,'reviewing','open','Review registration details')", [ids.jobReport]);
      await denied(() => query("select public.platform_review_report('user',$1,'dismissed','open','Stale report decision')", [ids.userReport]));
    });
    assert.equal(await scalar('select status from public.jobs where id=$1', [ids.job]), 'active');
    assert.equal(await scalar('select status from public.jobs where id=$1', [ids.expired]), 'closed', 'release never republishes expired jobs');
    assert.equal(await scalar('select status from public.jobs where id=$1', [ids.draft]), 'draft', 'release never publishes a former draft');
    assert.equal(await scalar('select reviewed_by from public.user_reports where id=$1', [ids.userReport]), ids.candidate);
    await as('authenticated', ids.owner, async () => {
      await query("select public.platform_review_deletion($1,'processing','requested','Confirm ownership before deletion')", [ids.candidate]);
      await denied(() => query("select public.platform_review_deletion($1,'completed','processing','Must not claim deletion')", [ids.candidate]));
      await query("select public.platform_set_staff($1,false,'platform_admin','Support access no longer needed')", [ids.candidate]);
    });
    await as('authenticated', ids.candidate, async () => {
      assert.equal(await scalar('select public.current_platform_role()'), null);
      await denied(() => query('select public.platform_overview()'));
      await denied(() => query("select public.platform_moderate_job($1,true,false,'active','Old session cannot moderate')", [ids.job]));
      assert.equal(await scalar('select status from public.account_deletion_requests where user_id=$1', [ids.candidate]), 'processing');
    });
    // Changing a registered email does not move the role to a new matching email.
    await query("update auth.users set email='owner-renamed@example.test' where id=$1", [ids.owner]);
    await query("insert into auth.users(id,email,email_confirmed_at)values($1,'owner@example.invalid',now())", [ids.replacement]);
    await as('authenticated', ids.replacement, () => denied(() => query('select public.platform_overview()')));
    await query("update auth.users set banned_until=now()+interval '1 day' where id=$1", [ids.owner]);
    await as('authenticated', ids.owner, () => denied(() => query('select public.platform_overview()')));
    await query('update auth.users set banned_until=null where id=$1', [ids.owner]);
    await as('authenticated', ids.owner, async () => {
      const audits = (await scalar("select public.platform_list('audit')")).items;
      assert.ok(audits.some(a => a.action === 'revoke_admin' && a.actor_id === ids.owner));
      assert.ok(audits.some(a => a.action === 'review_company' && a.before_state.status === 'pending' && a.after_state.status === 'verified'));
      assert.ok(audits.every(a => a.reason.length >= 5));
    });
    console.log('PASS admin database: verified UID bootstrap and rollback, metadata/legacy-role isolation, owner-only delegation, immediate revocation, protected audit, paginated reads, literal search, atomic reviews, company verification, non-bypassable job holds, safe release, report review and deletion review without false completion.');
    if (process.argv.includes('--control-center') || process.argv.includes('--marketplace')) await require('./test-control-center-db.cjs')({ db, query, scalar, as, denied, ids, read });
    if (process.argv.includes('--marketplace')) await require('./test-marketplace-db.cjs')({ db, query, scalar, as, denied, ids, read });
  } finally { await db.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

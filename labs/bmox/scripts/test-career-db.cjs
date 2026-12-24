// Runs real PostgreSQL SQL/PLpgSQL and RLS in an isolated WASM database, never the live project.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const db = new PGlite();
  await db.exec(`
 create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('role',current_setting('request.role',true)) $$;
 grant usage on schema auth,public to anon,authenticated,service_role;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create type public.application_stage as enum('submitted','reviewing','shortlisted','interview','offer','hired','rejected','withdrawn');
 create type public.verification_status as enum('unverified','pending','verified','rejected');
 create type public.notification_type as enum('job_match','application_update','message','profile_view','system');
 create table profiles(id uuid primary key,account_type text);
 create table candidate_profiles(user_id uuid primary key references profiles(id));
 create table career_fields(slug text unique);
 create table companies(id uuid primary key,name text,verification_status verification_status default 'pending',verified_at timestamptz);
 create table company_members(company_id uuid,user_id uuid,role text);
 create function can_manage_company(target_company_id uuid) returns boolean language sql stable security definer as $$ select exists(select 1 from company_members where company_id=target_company_id and user_id=auth.uid() and role in ('owner','admin','recruiter')) $$;
 create table locations(id uuid,slug text,city text);
 create table specializations(id uuid,slug text);
 create type public.work_mode as enum('on_site','hybrid','remote'); create type public.employment_type as enum('full_time','part_time','internship','freelance','contract'); create type public.job_status as enum('draft','active','paused','closed','archived');
 create table skills(id uuid primary key default gen_random_uuid(),slug text unique);
 create table jobs(id uuid primary key default gen_random_uuid(),created_by uuid,responsibilities text[],requirements text[],country_code text,salary_min integer,salary_max integer,currency text,published_at timestamptz,company_id uuid references companies(id),title text,status text,description text,city text,location_id uuid,specialization_id uuid,work_mode text,employment_type text);
 create table job_skills(job_id uuid,skill_id uuid,required boolean);
 create table applications(id uuid primary key default gen_random_uuid(),job_id uuid references jobs(id),candidate_id uuid references candidate_profiles(user_id),stage application_stage default 'submitted',submitted_at timestamptz default now(),updated_at timestamptz default now());
 alter table applications enable row level security;
 create policy participants on applications for select to authenticated using(candidate_id=auth.uid() or exists(select 1 from jobs j where j.id=job_id and can_manage_company(j.company_id)));
 create policy hiring on applications for update to authenticated using(exists(select 1 from jobs j where j.id=job_id and can_manage_company(j.company_id)));
 grant select,update on applications to authenticated;
 create table application_interviews(id uuid primary key default gen_random_uuid(),application_id uuid references applications(id),starts_at timestamptz,duration_minutes integer,location_type text,location_text text,status text,notes text);
 alter table application_interviews enable row level security;
 grant select on application_interviews to authenticated;
 create table notifications(id uuid primary key default gen_random_uuid(),user_id uuid,type notification_type,title text,body text,data jsonb,created_at timestamptz default now());
 create table saved_searches(id uuid,user_id uuid,is_active boolean,work_mode text,employment_type text,location_slug text,specialization_slug text,query text);
 create table conversations(id uuid,job_id uuid,candidate_id uuid);
 create table conversation_members(conversation_id uuid,user_id uuid);
 create function is_conversation_member(target uuid) returns boolean language sql stable security definer as $$select exists(select 1 from conversation_members where conversation_id=target and user_id=auth.uid())$$;
 grant select on jobs,companies,locations,specializations,career_fields to authenticated;
 grant all on companies,notifications,profiles to service_role;
 `);
  // Use the exact deployed verification-protection trigger, not a test approximation.
  const base = fs.readFileSync(
    "supabase/migrations/202608220001_initial_schema.sql",
    "utf8",
  );
  await db.exec(
    base.slice(
      base.indexOf(
        "create or replace function public.protect_company_verification()",
      ),
      base.indexOf(
        "create or replace function",
        base.indexOf("create trigger companies_protect_verification"),
      ),
    ),
  );
  await db.exec(
    fs.readFileSync(
      "supabase/migrations/202609180001_career_workspace.sql",
      "utf8",
    ),
  );
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002",
    h = "00000000-0000-4000-8000-000000000003",
    c = "00000000-0000-4000-8000-000000000004",
    j = "00000000-0000-4000-8000-000000000005";
  await db.exec(
    `insert into profiles values('${a}','candidate'),('${b}','candidate'),('${h}','company');insert into candidate_profiles values('${a}'),('${b}');insert into auth.users values('${a}','a@example.test',now()),('${b}','b@example.test',now());insert into career_fields values('healthcare');insert into companies(id,name)values('${c}','Test employer');insert into company_members values('${c}','${h}','owner');insert into jobs(id,company_id,title,status,work_mode,employment_type)values('${j}','${c}','Nurse','active','on_site','full_time');`,
  );
  async function as(role, id, fn) {
    await db.exec(
      `set role ${role};select set_config('request.uid','${id || ""}',false);select set_config('request.role','${role}',false);`,
    );
    try {
      return await fn();
    } finally {
      await db.exec("reset role");
    }
  }
  const query = (sql, params) => db.query(sql, params);
  const denied = async (fn) => {
    await assert.rejects(fn);
  };
  let share;
  await as("authenticated", a, async () => {
    await query(
      `insert into professional_entries(user_id,field_slug,kind,title)values($1,'healthcare','training','Clinical placement')returning id`,
      [a],
    );
    share = (
      await query(
        `insert into portfolio_publications(user_id,enabled,snapshot)values($1,true,'{"name":"A"}')returning share_id`,
        [a],
      )
    ).rows[0].share_id;
    await denied(() =>
      query(
        `insert into professional_entries(user_id,field_slug,kind,title)values($1,'healthcare','training','Unauthorized')`,
        [b],
      ),
    );
  });
  await as("authenticated", b, async () => {
    assert.equal(
      (await query("select * from professional_entries")).rows.length,
      0,
    );
    assert.equal(
      (await query("select * from portfolio_publications")).rows.length,
      0,
    );
    await denied(() =>
      query(
        `insert into professional_entries(user_id,field_slug,kind,title)values($1,'healthcare','training','Unauthorized')`,
        [a],
      ),
    );
  });
  await as("anon", "", async () => {
    assert.equal(
      (await query("select read_public_portfolio($1) p", [share])).rows[0].p
        .snapshot.name,
      "A",
    );
    await denied(() => query("select * from portfolio_publications"));
    await denied(() => query("select claim_notification_emails()"));
  });
  await as("authenticated", a, () =>
    query("update portfolio_publications set enabled=false where user_id=$1", [
      a,
    ]),
  );
  await as("anon", "", async () =>
    assert.equal(
      (await query("select read_public_portfolio($1) p", [share])).rows[0].p,
      null,
    ),
  );
  const app = (
    await query(
      "insert into applications(job_id,candidate_id)values($1,$2)returning id",
      [j, a],
    )
  ).rows[0].id;
  await as("authenticated", b, async () => {
    assert.equal(
      (await query("select * from application_history")).rows.length,
      0,
    );
    assert.equal(
      (await query("select my_application_workspace() p")).rows[0].p.length,
      0,
    );
  });
  await as("authenticated", h, () =>
    query("update applications set stage='interview' where id=$1", [app]),
  );
  await as("authenticated", a, async () => {
    const rows = (await query("select my_application_workspace() p")).rows[0].p;
    assert.equal(rows[0].history.length, 2);
    assert.equal(rows[0].stage, "interview");
    assert.equal(
      (await query("select * from application_history")).rows.length,
      2,
    );
  });
  const interview = (
    await query(
      "insert into application_interviews(application_id,starts_at,duration_minutes,location_type,location_text,status,notes)values($1,now()+interval '2 days',30,'video','https://example.test','scheduled','PRIVATE NOTE')returning id",
      [app],
    )
  ).rows[0].id;
  await as("authenticated", a, async () => {
    const i = (await query("select * from my_interviews()")).rows;
    assert.equal(i.length, 1);
    assert.equal(i[0].notes, undefined);
    assert.equal(
      (await query("select * from application_interviews")).rows.length,
      0,
    );
    await query("select respond_to_interview($1,'accepted')", [interview]);
  });
  await as("authenticated", b, () =>
    denied(() =>
      query("select respond_to_interview($1,'accepted')", [interview]),
    ),
  );
  await as("authenticated", h, async () => {
    await query(
      "insert into company_verification_requests(company_id,submitted_by,registration_reference,official_website)values($1,$2,'REFERENCE','https://example.test')",
      [c, h],
    );
    await denied(() =>
      query("select review_company_request($1,true,$2)", [
        c,
        "Fake self verification",
      ]),
    );
  });
  await as("service_role", "", () =>
    query("select review_company_request($1,true,$2)", [
      c,
      "Manually checked registration evidence",
    ]),
  );
  assert.equal(
    (await query("select verification_status from companies")).rows[0]
      .verification_status,
    "verified",
  );
  await as("authenticated", a, () =>
    query(
      "insert into notification_preferences(user_id,jobs,email_mode)values($1,false,'instant')",
      [a],
    ),
  );
  let n = (await query("select count(*)::int n from notifications")).rows[0].n;
  await query(
    "insert into notifications(user_id,type,title,body,data)values($1,'job_match','Muted','', '{}')",
    [a],
  );
  assert.equal(
    (await query("select count(*)::int n from notifications")).rows[0].n,
    n,
  );
  await query(
    "insert into notifications(user_id,type,title,body,data)values($1,'message','Message','private body','{}')",
    [a],
  );
  const first = await as("service_role", "", () =>
    query("select * from claim_notification_emails()"),
  );
  assert.equal(first.rows.length, 1);
  assert.ok(!JSON.stringify(first.rows).includes("private body"));
  assert.equal(
    (
      await as("service_role", "", () =>
        query("select * from claim_notification_emails()"),
      )
    ).rows.length,
    0,
    "Lease prevents duplicate concurrent delivery",
  );
  await query(
    "update email_deliveries set leased_until=now()-interval '1 second'",
  );
  const retry = await as("service_role", "", () =>
    query("select * from claim_notification_emails()"),
  );
  assert.equal(
    retry.rows[0].delivery_id,
    first.rows[0].delivery_id,
    "Same idempotency key on retry",
  );
  await as("authenticated", a, () =>
    query(
      "update notification_preferences set email_mode='off' where user_id=$1",
      [a],
    ),
  );
  await query(
    "update email_deliveries set leased_until=now()-interval '1 second'",
  );
  assert.equal(
    (
      await as("service_role", "", () =>
        query("select * from claim_notification_emails()"),
      )
    ).rows.length,
    0,
  );
  await db.exec(
    "insert into skills(slug)values('patient-care');insert into locations values(gen_random_uuid(),'irbid','Irbid');insert into specializations values(gen_random_uuid(),'nursing');",
  );
  const jobInput = {
    company_id: c,
    title: "Student nurse",
    description: "Training with a supervisor",
    responsibilities: ["Practice"],
    requirements: ["Enrolled student"],
    location_slug: "irbid",
    specialization_slug: "nursing",
    work_mode: "on_site",
    employment_type: "internship",
    salary_min: 100,
    salary_max: 200,
    publish: true,
    opportunity_path: "paid_training",
    experience_required: false,
  };
  await as("authenticated", a, () =>
    denied(() =>
      query("select create_career_opportunity($1,$2)", [
        jobInput,
        ["patient-care"],
      ]),
    ),
  );
  const newJob = (
    await as("authenticated", h, () =>
      query("select create_career_opportunity($1,$2) id", [
        jobInput,
        ["patient-care"],
      ]),
    )
  ).rows[0].id;
  assert.equal(
    (await query("select * from job_skills where job_id=$1", [newJob])).rows
      .length,
    1,
  );
  await as("authenticated", h, () =>
    denied(() =>
      query("select create_career_opportunity($1,$2)", [
        jobInput,
        ["not-a-skill"],
      ]),
    ),
  );
  assert.equal(
    (
      await query(
        "select count(*)::int n from jobs where title='Student nurse'",
      )
    ).rows[0].n,
    1,
    "Failed creation must be atomic",
  );
  console.log(
    "PASS career database: migration, owner isolation, public revocation, application history, private interview notes, response authorization, service-only verification, opt-out, email leases and retry identity.",
  );
  await db.close();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

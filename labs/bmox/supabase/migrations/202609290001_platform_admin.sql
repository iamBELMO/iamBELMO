begin;

-- Platform permissions are independent of editable profiles and signup metadata.
create table public.platform_staff (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('platform_owner', 'platform_admin')),
  granted_by uuid,
  granted_at timestamptz not null default now()
);
create table public.platform_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  actor_email text,
  action text not null,
  target_type text not null,
  target_id uuid not null,
  reason text not null check (char_length(reason) between 5 and 1000),
  before_state jsonb not null,
  after_state jsonb not null,
  created_at timestamptz not null default now()
);
create index platform_audit_created_idx on public.platform_audit_log(created_at desc, id desc);
alter table public.platform_staff enable row level security;
alter table public.platform_audit_log enable row level security;
revoke all on public.platform_staff, public.platform_audit_log from public, anon, authenticated;
revoke all on sequence public.platform_audit_log_id_seq from public, anon, authenticated;

-- Fail the entire migration rather than silently provision an unverified or wrong account.
-- This is a one-time UID grant. Recreating an account with this email does not inherit it.
do $$
declare owner_id uuid; matches integer;
begin
  select count(*) into matches from auth.users
  where lower(email) = 'owner@example.invalid' and deleted_at is null;
  if matches <> 1 then
    raise exception 'BMOX owner setup: expected one existing account for owner@example.invalid; found %', matches;
  end if;
  select id into owner_id from auth.users
  where lower(email) = 'owner@example.invalid' and deleted_at is null
    and email_confirmed_at is not null and (banned_until is null or banned_until <= now());
  if owner_id is null or not exists(select 1 from public.profiles where id = owner_id) then
    raise exception 'BMOX owner setup: confirm the email of the existing account before applying this migration';
  end if;
  insert into public.platform_staff(user_id, role) values(owner_id, 'platform_owner');
  insert into public.platform_audit_log(actor_id, actor_email, action, target_type, target_id, reason, before_state, after_state)
  values(owner_id, 'owner@example.invalid', 'owner_bootstrap', 'staff', owner_id,
    'Initial owner provisioned from the existing confirmed account', '{}'::jsonb, '{"role":"platform_owner"}'::jsonb);
end;
$$;

create function public.current_platform_role() returns text
language sql stable security definer set search_path = '' as $$
  select s.role from public.platform_staff s join auth.users u on u.id = s.user_id
  where s.user_id = auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now());
$$;
revoke all on function public.current_platform_role() from public, anon, authenticated;
grant execute on function public.current_platform_role() to authenticated;

-- Internal helpers have no Data API execution grants.
create function public.require_platform_staff(p_owner_only boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare staff_role text := public.current_platform_role();
begin
  if staff_role is null or (p_owner_only and staff_role <> 'platform_owner') then
    raise exception using errcode = '42501', message = 'Platform administrator permission required';
  end if;
end; $$;
create function public.record_platform_action(p_action text, p_type text, p_id uuid, p_reason text, p_before jsonb, p_after jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(trim(coalesce(p_reason, ''))) not between 5 and 1000 then
    raise exception using errcode = '22023', message = 'A review reason of 5 to 1000 characters is required';
  end if;
  insert into public.platform_audit_log(actor_id, actor_email, action, target_type, target_id, reason, before_state, after_state)
  values(auth.uid(), (select email from auth.users where id = auth.uid()), p_action, p_type, p_id,
    trim(p_reason), p_before, p_after);
end; $$;
revoke all on function public.require_platform_staff(boolean), public.record_platform_action(text,text,uuid,text,jsonb,jsonb)
from public, anon, authenticated, service_role;

alter table public.jobs add column admin_hidden boolean not null default false;
alter table public.jobs add column admin_previous_status public.job_status;
alter table public.opportunity_reports add column status text not null default 'open'
  check (status in ('open', 'reviewing', 'resolved', 'dismissed'));
alter table public.opportunity_reports add column review_note text;
alter table public.opportunity_reports add column reviewed_by uuid;
alter table public.opportunity_reports add column reviewed_at timestamptz;
alter table public.user_reports add column review_note text;
alter table public.user_reports add column reviewed_by uuid;
alter table public.user_reports add column reviewed_at timestamptz;
alter table public.account_deletion_requests add column review_note text;
alter table public.account_deletion_requests add column reviewed_by uuid;

-- Column privileges keep company/user clients from fabricating moderation fields.
-- Preserve all current, ordinary job columns, including those introduced by earlier releases.
do $$
declare ordinary_columns text;
begin
  select string_agg(quote_ident(attname), ', ' order by attnum) into ordinary_columns
  from pg_catalog.pg_attribute where attrelid = 'public.jobs'::regclass and attnum > 0 and not attisdropped
    and attname not in ('admin_hidden', 'admin_previous_status');
  revoke insert, update on public.jobs from authenticated;
  execute format('grant insert (%s), update (%s) on public.jobs to authenticated', ordinary_columns, ordinary_columns);
end; $$;
revoke insert on public.user_reports, public.opportunity_reports from authenticated;
grant insert(id, reporter_id, reported_user_id, conversation_id, category, details, created_at) on public.user_reports to authenticated;
grant insert(id, user_id, job_id, reason, created_at) on public.opportunity_reports to authenticated;

-- A hidden job cannot be republished by an ordinary company update. Existing RLS,
-- search, application and conversation checks already require status = active.
create function public.enforce_hidden_job() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.admin_hidden and coalesce(auth.jwt()->>'role', '') <> 'service_role'
      and current_user <> (select pg_catalog.pg_get_userbyid(relowner) from pg_catalog.pg_class where oid = 'public.jobs'::regclass) then
      raise exception using errcode = '42501', message = 'An administration hold must be released before deleting this opportunity';
    end if;
    return old;
  end if;
  if new.admin_hidden then new.status := 'paused'::public.job_status; end if;
  return new;
end; $$;
create trigger jobs_enforce_admin_hidden before insert or update or delete on public.jobs
for each row execute function public.enforce_hidden_job();
revoke all on function public.enforce_hidden_job() from public, anon, authenticated;

-- Trusted SECURITY DEFINER reviews run as the table owner, while direct user
-- updates retain the existing verification protection. No JWT claims are modified.
create or replace function public.protect_company_verification() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role'
    and current_user <> (select pg_catalog.pg_get_userbyid(relowner) from pg_catalog.pg_class where oid = 'public.companies'::regclass) then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending'; new.verified_at := null;
    else
      new.verification_status := old.verification_status; new.verified_at := old.verified_at;
    end if;
  end if;
  return new;
end; $$;

create function public.platform_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_platform_staff();
  return jsonb_build_object(
    'users', (select count(*) from auth.users where deleted_at is null),
    'companies', (select count(*) from public.companies),
    'active_jobs', (select count(*) from public.jobs where status = 'active'),
    'open_reports', (select count(*) from public.user_reports where status in ('open','reviewing'))
      + (select count(*) from public.opportunity_reports where status in ('open','reviewing')),
    'pending_verification', (select count(*) from public.company_verification_requests where status = 'pending'),
    'pending_deletions', (select count(*) from public.account_deletion_requests where status in ('requested','processing')),
    'errors_last_day', (select count(*) from public.client_errors where created_at >= now() - interval '1 day')
  );
end; $$;

create function public.platform_list(p_section text, p_query text default '', p_offset integer default 0, p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb; needle text := lower(trim(coalesce(p_query, '')));
begin
  perform public.require_platform_staff();
  if p_offset is null or p_offset < 0 or p_offset > 1000000 or p_limit is null or p_limit not between 1 and 40 or char_length(needle) > 160 then
    raise exception using errcode = '22023', message = 'Invalid page or search';
  end if;
  if p_section = 'users' then
    with scoped as (
      select p.id, u.email, p.full_name, p.account_type::text, p.city, u.created_at,
        u.email_confirmed_at is not null as confirmed, s.role as staff_role
      from public.profiles p join auth.users u on u.id = p.id left join public.platform_staff s on s.user_id = p.id
      where u.deleted_at is null and (needle = '' or strpos(lower(concat_ws(' ', u.email, p.full_name, p.id::text)), needle) > 0)
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by created_at desc, id limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'companies' then
    with scoped as (
      select c.id, c.name, c.city, c.website_url, c.verification_status::text, c.created_at,
        v.status as request_status, v.registration_reference, v.official_website, v.review_note, v.submitted_at
      from public.companies c left join public.company_verification_requests v on v.company_id = c.id
      where needle = '' or strpos(lower(concat_ws(' ', c.name, c.city, c.id::text)), needle) > 0
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by (request_status = 'pending') desc nulls last, created_at desc, id limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'jobs' then
    with scoped as (
      select j.id, j.title, j.city, j.status::text, j.admin_hidden, c.name as company_name, j.created_at,
        (select count(*) from public.applications a where a.job_id = j.id) as applications
      from public.jobs j join public.companies c on c.id = j.company_id
      where needle = '' or strpos(lower(concat_ws(' ', j.title, j.city, c.name, j.id::text)), needle) > 0
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by created_at desc, id limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'reports' then
    with scoped as (
      select r.id, 'user'::text as kind, r.status, r.category, r.details, r.review_note, r.created_at,
        p.full_name as subject, a.full_name as reporter, r.reported_user_id as subject_id
      from public.user_reports r join public.profiles p on p.id = r.reported_user_id join public.profiles a on a.id = r.reporter_id
      union all
      select r.id, 'opportunity', r.status, 'opportunity', r.reason, r.review_note, r.created_at,
        j.title, a.full_name, r.job_id
      from public.opportunity_reports r join public.jobs j on j.id = r.job_id join public.profiles a on a.id = r.user_id
    ), filtered as (select * from scoped where needle = '' or strpos(lower(concat_ws(' ', subject, reporter, category, status, id::text)), needle) > 0)
    select jsonb_build_object('total', (select count(*) from filtered), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from filtered order by (status in ('open','reviewing')) desc, created_at desc, id, kind limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'deletions' then
    with scoped as (
      select d.user_id as id, p.full_name, u.email, d.status, d.requested_at as created_at, d.review_note
      from public.account_deletion_requests d join public.profiles p on p.id = d.user_id join auth.users u on u.id = d.user_id
      where needle = '' or strpos(lower(concat_ws(' ', p.full_name, u.email, d.status, d.user_id::text)), needle) > 0
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by (status in ('requested','processing')) desc, created_at desc, id limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'audit' then
    with scoped as (
      select id::text, actor_id, actor_email, action, target_type, target_id, reason, before_state, after_state, created_at
      from public.platform_audit_log where needle = '' or strpos(lower(concat_ws(' ', actor_email, action, target_type, target_id::text)), needle) > 0
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by created_at desc, id::bigint desc limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  elsif p_section = 'errors' then
    with scoped as (
      select id::text, route, message, created_at from public.client_errors
      where needle = '' or strpos(lower(concat_ws(' ', route, message)), needle) > 0
    ) select jsonb_build_object('total', (select count(*) from scoped), 'items',
      coalesce((select jsonb_agg(to_jsonb(r)) from (select * from scoped order by created_at desc, id::bigint desc limit p_limit offset p_offset) r), '[]'::jsonb)) into result;
  else raise exception using errcode = '22023', message = 'Unknown administration section';
  end if;
  return result;
end; $$;

create function public.platform_set_staff(p_user_id uuid, p_grant boolean, p_expected_role text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous_role text;
begin
  perform pg_catalog.pg_advisory_xact_lock(13290001);
  perform public.require_platform_staff(true);
  select role into previous_role from public.platform_staff where user_id = p_user_id;
  if previous_role = 'platform_owner' or p_user_id = auth.uid() then
    raise exception using errcode = '42501', message = 'The owner role cannot be changed from the app';
  end if;
  if coalesce(previous_role, 'none') is distinct from p_expected_role then
    raise exception using errcode = 'PT409', message = 'Permissions changed. Refresh before retrying';
  end if;
  if p_grant is null then raise exception 'A grant decision is required'; end if;
  if p_grant then
    if not exists(select 1 from auth.users u join public.profiles p on p.id = u.id where u.id = p_user_id
      and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now())) then
      raise exception using errcode = '22023', message = 'Only an existing confirmed account can become an administrator';
    end if;
    insert into public.platform_staff(user_id, role, granted_by) values(p_user_id, 'platform_admin', auth.uid())
      on conflict(user_id) do update set role = 'platform_admin', granted_by = auth.uid(), granted_at = now();
  else
    if previous_role is null then raise exception 'This account is not an administrator'; end if;
    delete from public.platform_staff where user_id = p_user_id;
  end if;
  perform public.record_platform_action(case when p_grant then 'grant_admin' else 'revoke_admin' end, 'staff', p_user_id, p_reason,
    jsonb_build_object('role', previous_role), jsonb_build_object('role', case when p_grant then 'platform_admin' else null end));
end; $$;

create function public.platform_moderate_job(p_job_id uuid, p_hidden boolean, p_expected_hidden boolean, p_expected_status public.job_status, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare job public.jobs; next_status public.job_status;
begin
  perform public.require_platform_staff();
  select * into job from public.jobs where id = p_job_id for update;
  if not found then raise exception 'Opportunity not found'; end if;
  if job.admin_hidden is distinct from p_expected_hidden or job.status is distinct from p_expected_status then
    raise exception using errcode = 'PT409', message = 'Opportunity changed. Refresh before retrying';
  end if;
  if p_hidden is null or p_hidden = job.admin_hidden then raise exception 'No moderation change requested'; end if;
  next_status := case when p_hidden then 'paused'::public.job_status
    when job.expires_at <= now() then 'closed'::public.job_status else coalesce(job.admin_previous_status, 'paused'::public.job_status) end;
  update public.jobs set admin_hidden = p_hidden,
    admin_previous_status = case when p_hidden then job.status else null end, status = next_status where id = p_job_id;
  perform public.record_platform_action(case when p_hidden then 'hide_job' else 'release_job' end, 'job', p_job_id, p_reason,
    jsonb_build_object('hidden', job.admin_hidden, 'status', job.status), jsonb_build_object('hidden', p_hidden, 'status', next_status));
end; $$;

create function public.platform_review_company(p_company_id uuid, p_approved boolean, p_expected_status text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous_status text; next_status text;
begin
  perform public.require_platform_staff();
  -- Lock the company first so concurrent reviews and verification writes serialize.
  perform 1 from public.companies where id = p_company_id for update;
  select status into previous_status from public.company_verification_requests where company_id = p_company_id for update;
  if not found then raise exception using errcode = '22023', message = 'A submitted verification request is required'; end if;
  if previous_status is distinct from p_expected_status then
    raise exception using errcode = 'PT409', message = 'Verification changed. Refresh before retrying';
  end if;
  if p_approved is null then raise exception 'A verification decision is required'; end if;
  next_status := case when p_approved then 'verified' else 'rejected' end;
  update public.company_verification_requests set status = next_status, review_note = trim(p_reason), reviewed_at = now() where company_id = p_company_id;
  update public.companies set verification_status = next_status::public.verification_status,
    verified_at = case when p_approved then now() else null end where id = p_company_id;
  perform public.record_platform_action('review_company', 'company', p_company_id, p_reason,
    jsonb_build_object('status', previous_status), jsonb_build_object('status', next_status));
end; $$;

create function public.platform_review_report(p_kind text, p_id uuid, p_status text, p_expected_status text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous_status text;
begin
  perform public.require_platform_staff();
  if p_status is null or p_status not in ('open','reviewing','resolved','dismissed') then raise exception 'Invalid report status'; end if;
  if p_kind = 'user' then select status into previous_status from public.user_reports where id = p_id for update;
  elsif p_kind = 'opportunity' then select status into previous_status from public.opportunity_reports where id = p_id for update;
  else raise exception 'Invalid report kind'; end if;
  if previous_status is null then raise exception 'Report not found'; end if;
  if previous_status is distinct from p_expected_status then
    raise exception using errcode = 'PT409', message = 'Report changed. Refresh before retrying';
  end if;
  if p_kind = 'user' then
    update public.user_reports set status = p_status, review_note = trim(p_reason), reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  else
    update public.opportunity_reports set status = p_status, review_note = trim(p_reason), reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  end if;
  perform public.record_platform_action('review_report', p_kind || '_report', p_id, p_reason,
    jsonb_build_object('status', previous_status), jsonb_build_object('status', p_status));
end; $$;

create function public.platform_review_deletion(p_user_id uuid, p_status text, p_expected_status text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous_status text;
begin
  perform public.require_platform_staff(true);
  -- Reviewing a request is not a claim that its data has been deleted.
  if p_status is null or p_status not in ('processing','cancelled') then raise exception 'Invalid deletion review status'; end if;
  select status into previous_status from public.account_deletion_requests where user_id = p_user_id for update;
  if previous_status is null then raise exception 'Deletion request not found'; end if;
  if previous_status is distinct from p_expected_status then
    raise exception using errcode = 'PT409', message = 'Deletion request changed. Refresh before retrying';
  end if;
  if previous_status = 'completed' then raise exception 'Completed deletion requests cannot be reopened'; end if;
  update public.account_deletion_requests set status = p_status, review_note = trim(p_reason), reviewed_by = auth.uid() where user_id = p_user_id;
  perform public.record_platform_action('review_deletion', 'deletion_request', p_user_id, p_reason,
    jsonb_build_object('status', previous_status), jsonb_build_object('status', p_status));
end; $$;

revoke all on function public.platform_overview(), public.platform_list(text,text,integer,integer),
  public.platform_set_staff(uuid,boolean,text,text), public.platform_moderate_job(uuid,boolean,boolean,public.job_status,text),
  public.platform_review_company(uuid,boolean,text,text), public.platform_review_report(text,uuid,text,text,text),
  public.platform_review_deletion(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.platform_overview(), public.platform_list(text,text,integer,integer),
  public.platform_set_staff(uuid,boolean,text,text), public.platform_moderate_job(uuid,boolean,boolean,public.job_status,text),
  public.platform_review_company(uuid,boolean,text,text), public.platform_review_report(text,uuid,text,text,text),
  public.platform_review_deletion(uuid,text,text,text) to authenticated;

notify pgrst, 'reload schema';
commit;

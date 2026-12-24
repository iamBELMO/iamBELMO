begin;

-- Roles are server-owned; neither signup metadata nor editable profiles grant access.
alter table public.platform_staff drop constraint platform_staff_role_check;
alter table public.platform_staff add constraint platform_staff_role_check check(role in
 ('platform_owner','platform_admin','moderator','verification_reviewer','support'));

create function public.require_platform_scope(p_scope text, p_write boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare r text := public.current_platform_role();
begin
 if r is null or not (r in ('platform_owner','platform_admin') or
   (r='moderator' and p_scope in ('reports','jobs')) or
   (r='verification_reviewer' and p_scope='companies') or
   (r='support' and p_scope in ('errors','appeals'))) then
   raise exception using errcode='42501',message='This staff role cannot access this area';
 end if;
 if p_scope='owner' and r<>'platform_owner' then raise exception using errcode='42501',message='Owner permission required'; end if;
 if p_write and coalesce(auth.jwt()->>'aal','aal1')<>'aal2' then
   raise exception using errcode='PT403',message='Verify your authenticator code before this action';
 end if;
end; $$;
revoke all on function public.require_platform_scope(text,boolean) from public,anon,authenticated;

-- Extend existing RPCs in place, keeping their signatures, locking and audit behavior.
do $$ declare f record; definition text; scope text;
begin
 for f in select p.oid,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in ('platform_set_staff','platform_moderate_job','platform_review_company','platform_review_report','platform_review_deletion','platform_list') loop
   definition := pg_get_functiondef(f.oid);
   scope := case f.proname when 'platform_set_staff' then 'owner' when 'platform_review_deletion' then 'owner'
    when 'platform_moderate_job' then 'jobs' when 'platform_review_company' then 'companies' else 'reports' end;
   if f.proname='platform_list' then
    definition := replace(definition,'perform public.require_platform_staff();','perform public.require_platform_scope(p_section);');
   else
    definition := replace(replace(definition,'perform public.require_platform_staff(true);',format('perform public.require_platform_scope(%L,true);',scope)),
      'perform public.require_platform_staff();',format('perform public.require_platform_scope(%L,true);',scope));
   end if;
   execute definition;
 end loop;
end $$;

create function public.platform_assign_role(p_user uuid,p_role text,p_expected text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare previous text;
begin
 perform public.require_platform_scope('owner',true);
 if p_user=auth.uid() then raise exception 'You cannot change your own role'; end if;
 perform pg_advisory_xact_lock(13290001);
 select role into previous from public.platform_staff where user_id=p_user;
 if previous='platform_owner' then raise exception 'Owner role is protected'; end if;
 if coalesce(previous,'none')<>p_expected then raise exception using errcode='PT409',message='Role changed. Refresh first'; end if;
 if p_role not in ('none','platform_admin','moderator','verification_reviewer','support') or p_role is null then raise exception 'Invalid role'; end if;
 if not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=now())) then raise exception 'An active verified account is required'; end if;
 if p_role='none' then delete from public.platform_staff where user_id=p_user;
 else insert into public.platform_staff(user_id,role,granted_by) values(p_user,p_role,auth.uid()) on conflict(user_id) do update set role=excluded.role,granted_by=excluded.granted_by,granted_at=now(); end if;
 perform public.record_platform_action('assign_role','staff',p_user,p_reason,jsonb_build_object('role',previous),jsonb_build_object('role',p_role));
end; $$;

create table public.platform_content (
 key text primary key check(key in ('announcement','services','faq')),
 draft jsonb not null default '{}' check(jsonb_typeof(draft)='object' and octet_length(draft::text)<=12000),
 published jsonb not null default '{}' check(jsonb_typeof(published)='object' and octet_length(published::text)<=12000),
 revision integer not null default 0,
 published_at timestamptz,
 updated_at timestamptz not null default now()
);
alter table public.platform_content enable row level security;
revoke all on public.platform_content from public,anon,authenticated;
insert into public.platform_content(key) values('announcement'),('services'),('faq');
create function public.read_site_content() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(key,published),'{}') from public.platform_content where published_at is not null;
$$;
create function public.platform_content_editor(p_key text,p_value jsonb default null,p_expected integer default null,p_publish boolean default false,p_reason text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.platform_content;
begin
 perform public.require_platform_scope('content',p_value is not null or p_publish);
 select * into r from public.platform_content where key=p_key for update;
 if not found then raise exception 'Unknown content section'; end if;
 if p_value is not null or p_publish then
  if p_expected is distinct from r.revision then raise exception using errcode='PT409',message='Content changed. Reload before saving'; end if;
  if p_value is not null and (jsonb_typeof(p_value)<>'object' or octet_length(p_value::text)>12000
   or (p_value ? 'title' and jsonb_typeof(p_value->'title')<>'string')
   or (p_value ? 'body' and jsonb_typeof(p_value->'body')<>'string')
   or (p_value ? 'url' and jsonb_typeof(p_value->'url')<>'string')
   or char_length(coalesce(p_value->>'title',''))>160 or char_length(coalesce(p_value->>'body',''))>6000
   or (coalesce(p_value->>'url','')<>'' and (p_value->>'url') !~ '^https://[^[:space:]]+$')) then raise exception 'Invalid content'; end if;
  update public.platform_content set draft=coalesce(p_value,draft),published=case when p_publish then coalesce(p_value,draft) else published end,
   published_at=case when p_publish then now() else published_at end,revision=revision+1,updated_at=now() where key=p_key;
  perform public.record_platform_action(case when p_publish then 'publish_content' else 'save_content_draft' end,'content',auth.uid(),p_reason,to_jsonb(r),jsonb_build_object('key',p_key,'revision',r.revision+1));
 end if;
 return (select to_jsonb(c) from public.platform_content c where key=p_key);
end; $$;

create function public.platform_insights() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.require_platform_scope('analytics');
 return jsonb_build_object('as_of',now(),'period_start',now()-interval '30 days',
 'applications_30d',(select count(*) from public.applications where submitted_at>=now()-interval '30 days'),
 'interviewed_30d',(select count(distinct a.id) from public.applications a join public.application_history h on h.application_id=a.id and h.stage='interview' where a.submitted_at>=now()-interval '30 days'),
 'complete_profiles',(select count(*) from public.candidate_profiles where profile_completion>=80),
 'candidate_profiles',(select count(*) from public.candidate_profiles),
 'expired_jobs',(select count(*) from public.jobs where status='active' and expires_at<now()),
 'recurring_errors',coalesce((select jsonb_agg(x) from(select left(message,160) message,count(*) occurrences from public.client_errors where created_at>=now()-interval '7 days' group by left(message,160) order by count(*) desc limit 10)x),'[]'),
 'underserved_tracks',coalesce((select jsonb_agg(x) from(select s.slug,count(j.id) opportunities from public.specializations s left join public.jobs j on j.specialization_id=s.id and j.status='active' and (j.expires_at is null or j.expires_at>now()) group by s.slug order by count(j.id),s.slug limit 20)x),'[]'));
end; $$;

-- Follow notifications reuse the existing preference filter and email outbox.
create table public.company_follows(
 user_id uuid not null references public.profiles(id) on delete cascade,
 company_id uuid not null references public.companies(id) on delete cascade,
 created_at timestamptz not null default now(),primary key(user_id,company_id)
);
create index company_follows_company on public.company_follows(company_id);
alter table public.company_follows enable row level security;
revoke all on public.company_follows from public,anon,authenticated;
create policy own_follows on public.company_follows for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,delete on public.company_follows to authenticated;
create function public.notify_company_followers() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='active' and (tg_op='INSERT' or old.status<>'active') then
 insert into public.notifications(user_id,type,title,body,data)
 select f.user_id,'job_match','New opportunity from a company you follow',new.title,jsonb_build_object('job_id',new.id,'company_id',new.company_id)
 from public.company_follows f where f.company_id=new.company_id and not exists
 (select 1 from public.notifications n where n.user_id=f.user_id and n.data->>'job_id'=new.id::text);
 end if; return new;
end; $$;
create trigger jobs_follow_notifications after insert or update of status on public.jobs for each row execute function public.notify_company_followers();

create table public.company_culture(
 company_id uuid primary key references public.companies(id) on delete cascade,
 about_team text not null default '' check(char_length(about_team)<=3000),
 working_style text not null default '' check(char_length(working_style)<=3000),
 benefits text not null default '' check(char_length(benefits)<=2000)
);
alter table public.company_culture enable row level security;
revoke all on public.company_culture from public,anon,authenticated;
create policy read_culture on public.company_culture for select to authenticated using(true);
create policy manage_culture on public.company_culture for all to authenticated using(public.can_manage_company(company_id)) with check(public.can_manage_company(company_id));
grant select,insert,update on public.company_culture to authenticated;

create table public.career_challenges(
 id uuid primary key default gen_random_uuid(),company_id uuid not null references public.companies(id),
 title text not null check(char_length(title) between 5 and 160),
 field_slug text not null references public.career_fields(slug),
 brief text not null check(char_length(brief) between 30 and 4000),
 minutes integer not null check(minutes between 10 and 120),
 closes_at timestamptz not null,created_at timestamptz not null default now(),
 rights text not null default 'You keep ownership. Evaluation only; no commercial use without a separate agreement.',
 status text not null default 'open' check(status in ('open','closed')),
 check(rights='You keep ownership. Evaluation only; no commercial use without a separate agreement.')
);
create table public.challenge_submissions(
 id uuid primary key default gen_random_uuid(),challenge_id uuid not null references public.career_challenges(id),
 user_id uuid not null references public.candidate_profiles(user_id),
 summary text not null check(char_length(summary) between 20 and 4000),
 evidence_url text not null check(evidence_url ~ '^https://[^[:space:]]+$' and char_length(evidence_url)<=1000),
 created_at timestamptz not null default now(),unique(challenge_id,user_id)
);
alter table public.career_challenges enable row level security;
alter table public.challenge_submissions enable row level security;
revoke all on public.career_challenges,public.challenge_submissions from public,anon,authenticated;
create policy read_challenges on public.career_challenges for select to authenticated using(true);
create policy create_challenges on public.career_challenges for insert to authenticated with check(public.can_manage_company(company_id) and closes_at>now() and closes_at<now()+interval '90 days');
create policy manage_challenges on public.career_challenges for update to authenticated using(public.can_manage_company(company_id)) with check(public.can_manage_company(company_id));
create policy read_submissions on public.challenge_submissions for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.career_challenges c where c.id=challenge_id and public.can_manage_company(c.company_id)));
create policy submit_challenge on public.challenge_submissions for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.career_challenges c where c.id=challenge_id and c.status='open' and c.closes_at>now()));
create policy withdraw_submission on public.challenge_submissions for delete to authenticated using(user_id=auth.uid());
grant select,insert on public.career_challenges to authenticated;
grant update(status) on public.career_challenges to authenticated;
grant select,insert,delete on public.challenge_submissions to authenticated;

-- New RPCs are opt-in, never exposed by PostgreSQL's default PUBLIC execution.
revoke all on function public.platform_assign_role(uuid,text,text,text),public.read_site_content(),public.platform_content_editor(text,jsonb,integer,boolean,text),public.platform_insights(),public.notify_company_followers() from public,anon,authenticated;
grant execute on function public.read_site_content() to anon,authenticated;
grant execute on function public.platform_assign_role(uuid,text,text,text),public.platform_content_editor(text,jsonb,integer,boolean,text),public.platform_insights() to authenticated;
commit;

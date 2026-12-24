begin;

alter table public.jobs add column opportunity_path text not null default 'general'
  check (opportunity_path in ('general','university_training','paid_training','graduate','student'));
alter table public.jobs add column experience_required boolean;

create table public.professional_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
 field_slug text not null references public.career_fields(slug),
 kind text not null check(kind in ('training','certificate','practice','publication','achievement')),
 title text not null check(char_length(title) between 2 and 160),
 organization text not null default '' check(char_length(organization)<=160),
 description text not null default '' check(char_length(description)<=2000),
 evidence_url text check(evidence_url is null or (char_length(evidence_url)<=1000 and evidence_url ~ '^https://')),
 created_at timestamptz not null default now()
);
alter table public.professional_entries enable row level security;
create policy "Owners manage professional entries" on public.professional_entries for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "Applied hiring teams read professional entries" on public.professional_entries for select to authenticated using(exists(select 1 from public.applications a join public.jobs j on j.id=a.job_id where a.candidate_id=user_id and public.can_manage_company(j.company_id)));
grant select,insert,update,delete on public.professional_entries to authenticated;

-- Publishing is explicit: a snapshot contains only fields its owner selects.
create table public.portfolio_publications (
 user_id uuid primary key references public.candidate_profiles(user_id) on delete cascade,
 share_id uuid not null unique default gen_random_uuid(),
 enabled boolean not null default false,
 snapshot jsonb not null default '{}' check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=60000),
 updated_at timestamptz not null default now()
);
alter table public.portfolio_publications enable row level security;
create policy "Owners manage publication" on public.portfolio_publications for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,update,delete on public.portfolio_publications to authenticated;
create function public.read_public_portfolio(p_share_id uuid) returns jsonb language sql stable security definer set search_path=public as $$
 select jsonb_build_object('snapshot',snapshot,'updated_at',updated_at) from public.portfolio_publications where share_id=p_share_id and enabled;
$$;
revoke all on function public.read_public_portfolio(uuid) from public;
grant execute on function public.read_public_portfolio(uuid) to anon,authenticated;

create table public.application_history (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null references public.applications(id) on delete cascade,
 stage public.application_stage not null,
 occurred_at timestamptz not null default now()
);
alter table public.application_history enable row level security;
create policy "Participants read application history" on public.application_history for select to authenticated using(exists(select 1 from public.applications a where a.id=application_id));
grant select on public.application_history to authenticated;
insert into public.application_history(application_id,stage,occurred_at) select id,stage,updated_at from public.applications;
create function public.record_application_progress() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='INSERT' or new.stage is distinct from old.stage then
  insert into public.application_history(application_id,stage) values(new.id,new.stage);
  insert into public.notifications(user_id,type,title,body,data) values(new.candidate_id,'application_update','Application update',new.stage::text,jsonb_build_object('application_id',new.id,'job_id',new.job_id));
 end if;
 return new;
end; $$;
create trigger applications_progress after insert or update of stage on public.applications for each row execute function public.record_application_progress();

-- Candidate access excludes private hiring notes.
alter table public.application_interviews add column candidate_response text not null default 'pending' check(candidate_response in ('pending','accepted','declined'));
create function public.my_interviews() returns table(id uuid,application_id uuid,starts_at timestamptz,duration_minutes integer,location_type text,location_text text,status text,candidate_response text) language sql stable security definer set search_path=public as $$
 select i.id,i.application_id,i.starts_at,i.duration_minutes,i.location_type,i.location_text,i.status,i.candidate_response from public.application_interviews i join public.applications a on a.id=i.application_id where a.candidate_id=auth.uid();
$$;
revoke all on function public.my_interviews() from public;
grant execute on function public.my_interviews() to authenticated;

create function public.respond_to_interview(p_id uuid,p_response text) returns void language plpgsql security definer set search_path=public as $$
begin
 if p_response not in ('accepted','declined') then raise exception 'Invalid response'; end if;
 update public.application_interviews i set candidate_response=p_response where i.id=p_id and status='scheduled' and exists(select 1 from public.applications a where a.id=i.application_id and a.candidate_id=auth.uid());
 if not found then raise exception 'Interview unavailable'; end if;
end; $$;
revoke all on function public.respond_to_interview(uuid,text) from public;
grant execute on function public.respond_to_interview(uuid,text) to authenticated;
create function public.notify_interview() returns trigger language plpgsql security definer set search_path=public as $$
declare a public.applications;
begin
 select * into a from public.applications where id=new.application_id;
 if tg_op='INSERT' or new.starts_at is distinct from old.starts_at or new.status is distinct from old.status then
 insert into public.notifications(user_id,type,title,body,data) values(a.candidate_id,'application_update','Interview update',new.starts_at::text,jsonb_build_object('application_id',a.id,'interview_id',new.id));
 end if;
 return new;
end; $$;
create trigger interview_notification after insert or update on public.application_interviews for each row execute function public.notify_interview();

create table public.company_verification_requests (
 company_id uuid primary key references public.companies(id) on delete cascade,
 submitted_by uuid not null references public.profiles(id),
 registration_reference text not null check(char_length(registration_reference) between 3 and 300),
 official_website text not null check(official_website ~ '^https://' and char_length(official_website)<=1000),
 status text not null default 'pending' check(status in ('pending','verified','rejected')),
 review_note text,
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz
);
alter table public.company_verification_requests enable row level security;
create policy "Managers read verification requests" on public.company_verification_requests for select to authenticated using(public.can_manage_company(company_id));
create policy "Managers submit verification requests" on public.company_verification_requests for insert to authenticated with check(public.can_manage_company(company_id) and submitted_by=auth.uid() and status='pending' and reviewed_at is null and review_note is null);
grant select,insert on public.company_verification_requests to authenticated;
-- Service-only review, never accept a client-supplied verified flag.
create function public.review_company_request(p_company_id uuid,p_approved boolean,p_note text) returns void language plpgsql security definer set search_path=public as $$
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'Service role required'; end if;
 if length(trim(coalesce(p_note,'')))<5 then raise exception 'Review evidence required'; end if;
 update public.company_verification_requests set status=case when p_approved then 'verified' else 'rejected' end, review_note=left(p_note,2000),reviewed_at=now() where company_id=p_company_id;
 if not found then raise exception 'Request not found'; end if;
 update public.companies set verification_status=(case when p_approved then 'verified' else 'rejected' end)::public.verification_status,verified_at=case when p_approved then now() else null end where id=p_company_id;
end; $$;
revoke all on function public.review_company_request(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.review_company_request(uuid,boolean,text) to service_role;

create table public.opportunity_reports (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 job_id uuid not null references public.jobs(id) on delete cascade,
 reason text not null check(char_length(reason) between 5 and 2000),
 created_at timestamptz not null default now(),
 unique(user_id,job_id)
);
alter table public.opportunity_reports enable row level security;
create policy "Users read own opportunity reports" on public.opportunity_reports for select to authenticated using(user_id=auth.uid());
create policy "Users report opportunities" on public.opportunity_reports for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.jobs where id=job_id and status='active'));
grant select,insert on public.opportunity_reports to authenticated;

create table public.notification_preferences (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 jobs boolean not null default true,
 applications boolean not null default true,
 messages boolean not null default true,
 email_mode text not null default 'off' check(email_mode in ('off','instant','daily'))
);
alter table public.notification_preferences enable row level security;
create policy "Owners manage notification preferences" on public.notification_preferences for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,update on public.notification_preferences to authenticated;

-- A durable delivery batch fixes the idempotency key across retries.
create table public.email_deliveries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 notification_ids uuid[] not null,
 created_at timestamptz not null default now(),
 leased_until timestamptz,
 attempts integer not null default 0,
 sent_at timestamptz,
 last_error text,
 abandoned boolean not null default false
);
create table public.notification_email_queue (
 notification_id uuid primary key references public.notifications(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 due_at timestamptz not null,
 delivery_id uuid references public.email_deliveries(id) on delete set null
);
alter table public.email_deliveries enable row level security;
alter table public.notification_email_queue enable row level security;
revoke all on public.email_deliveries,public.notification_email_queue from anon,authenticated;
grant all on public.email_deliveries,public.notification_email_queue to service_role;
create function public.filter_notification() returns trigger language plpgsql security definer set search_path=public as $$
declare pref public.notification_preferences;
begin
 select * into pref from public.notification_preferences where user_id=new.user_id;
 if (new.type='job_match' and pref.jobs=false) or (new.type='application_update' and pref.applications=false) or (new.type='message' and pref.messages=false) then return null; end if;
 return new;
end; $$;
create trigger notifications_preferences before insert on public.notifications for each row execute function public.filter_notification();
create function public.queue_notification_email() returns trigger language plpgsql security definer set search_path=public as $$
declare mode text;
begin
 select email_mode into mode from public.notification_preferences where user_id=new.user_id;
 if mode in ('instant','daily') then
 insert into public.notification_email_queue(notification_id,user_id,due_at) values(new.id,new.user_id,case when mode='daily' then date_trunc('day',now() at time zone 'Asia/Amman') at time zone 'Asia/Amman'+interval '1 day' else now() end);
 end if;
 return new;
end; $$;
create trigger notifications_email after insert on public.notifications for each row execute function public.queue_notification_email();
create function public.claim_notification_emails() returns table(delivery_id uuid,recipient text,items jsonb) language plpgsql security definer set search_path=public as $$
declare batch record; ids uuid[]; delivery uuid;
begin
 -- Serializes the short claim transaction, not the external HTTP request.
 perform pg_advisory_xact_lock(1200918);
 update public.email_deliveries set abandoned=true,last_error='Retry window expired; manual review required' where sent_at is null and not abandoned and created_at<now()-interval '23 hours';
 for batch in select q.user_id from public.notification_email_queue q join public.notification_preferences p on p.user_id=q.user_id join auth.users u on u.id=q.user_id where q.delivery_id is null and q.due_at<=now() and p.email_mode<>'off' and u.email_confirmed_at is not null group by q.user_id limit 20 loop
 select array_agg(notification_id) into ids from (select q.notification_id from public.notification_email_queue q where q.user_id=batch.user_id and q.delivery_id is null and q.due_at<=now() order by q.due_at,q.notification_id limit 50) x;
 insert into public.email_deliveries(user_id,notification_ids) values(batch.user_id,ids) returning id into delivery;
 update public.notification_email_queue set delivery_id=delivery where notification_id=any(ids);
 end loop;
 return query with claimed as (
 update public.email_deliveries d set leased_until=now()+interval '5 minutes',attempts=attempts+1
 where d.id in (select e.id from public.email_deliveries e join public.notification_preferences p on p.user_id=e.user_id where e.sent_at is null and not e.abandoned and (e.leased_until is null or e.leased_until<now()) and p.email_mode<>'off' order by e.created_at limit 20) returning d.*)
 select c.id,u.email::text,coalesce((select jsonb_agg(jsonb_build_object('title',n.title,'type',n.type)) from public.notifications n where n.id=any(c.notification_ids)),'[]'::jsonb) from claimed c join auth.users u on u.id=c.user_id where u.email_confirmed_at is not null;
end; $$;
revoke all on function public.claim_notification_emails() from public,anon,authenticated;
grant execute on function public.claim_notification_emails() to service_role;

create index professional_entries_owner_idx on public.professional_entries(user_id,created_at desc);
create index application_history_application_idx on public.application_history(application_id,occurred_at);
create index notification_queue_due_idx on public.notification_email_queue(due_at) where delivery_id is null;

alter table public.saved_searches add column opportunity_path text check(opportunity_path in ('general','university_training','paid_training','graduate','student'));
alter table public.saved_searches add column experience_required boolean;
create or replace function public.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'active'
     or (tg_op = 'UPDATE' and old.status = 'active') then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  select
    ss.user_id,
    'job_match'::public.notification_type,
    'A saved BMOX search has a new match',
    new.title || case when new.city is not null then ' · ' || new.city else '' end,
    jsonb_build_object('job_id', new.id, 'saved_search_id', ss.id)
  from public.saved_searches ss
  left join public.locations l on l.id = new.location_id
  left join public.specializations s on s.id = new.specialization_id
  left join public.companies c on c.id = new.company_id
  where ss.is_active
    and (ss.opportunity_path is null or ss.opportunity_path = new.opportunity_path)
    and (ss.experience_required is null or ss.experience_required = new.experience_required)
    and (ss.work_mode is null or ss.work_mode = new.work_mode)
    and (ss.employment_type is null or ss.employment_type = new.employment_type)
    and (ss.location_slug is null or ss.location_slug = l.slug or new.work_mode = 'remote')
    and (ss.specialization_slug is null or ss.specialization_slug = s.slug)
    and (
      btrim(ss.query) = ''
      or lower(new.title || ' ' || coalesce(new.description, '') || ' ' || coalesce(c.name, ''))
         like '%' || lower(btrim(ss.query)) || '%'
    )
    and not exists (
      select 1 from public.notifications n
      where n.user_id = ss.user_id
        and n.type = 'job_match'
        and n.data ->> 'job_id' = new.id::text
        and n.data ->> 'saved_search_id' = ss.id::text
    );

  return new;
end;
$$;


create function public.my_application_workspace() returns jsonb language sql stable security definer set search_path=public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'job_id',a.job_id,'title',j.title,'company',c.name,'stage',a.stage,'submitted_at',a.submitted_at,'history',coalesce((select jsonb_agg(jsonb_build_object('stage',h.stage,'occurred_at',h.occurred_at) order by h.occurred_at) from public.application_history h where h.application_id=a.id),'[]'::jsonb)) order by a.submitted_at desc),'[]'::jsonb)
 from public.applications a join public.jobs j on j.id=a.job_id join public.companies c on c.id=j.company_id where a.candidate_id=auth.uid();
$$;
revoke all on function public.my_application_workspace() from public;
grant execute on function public.my_application_workspace() to authenticated;
create function public.conversation_opportunity(p_conversation_id uuid) returns jsonb language sql stable security definer set search_path=public as $$
 select jsonb_build_object('id',j.id,'title',j.title,'company',co.name,'application_id',a.id,'candidate_id',c.candidate_id,'can_manage',public.can_manage_company(j.company_id)) from public.conversations c join public.jobs j on j.id=c.job_id join public.companies co on co.id=j.company_id left join public.applications a on a.job_id=j.id and a.candidate_id=c.candidate_id where c.id=p_conversation_id and public.is_conversation_member(c.id);
$$;
revoke all on function public.conversation_opportunity(uuid) from public;
grant execute on function public.conversation_opportunity(uuid) to authenticated;


create function public.reset_pending_email_choices() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.email_mode is distinct from old.email_mode or new.jobs is distinct from old.jobs or new.applications is distinct from old.applications or new.messages is distinct from old.messages then
 update public.email_deliveries set abandoned=true,last_error='Recipient changed notification choices' where user_id=new.user_id and sent_at is null;
 delete from public.notification_email_queue where user_id=new.user_id and delivery_id is null;
 end if;
 return new;
end; $$;
create trigger notification_choices_reset after update on public.notification_preferences for each row execute function public.reset_pending_email_choices();
create function public.create_career_opportunity(p_job jsonb,p_skill_slugs text[]) returns uuid language plpgsql security definer set search_path=public as $$
declare company uuid; job uuid; city_name text; location uuid; specialization uuid; supplied integer;found_skills integer;
begin
 company=(p_job->>'company_id')::uuid;
 if auth.uid() is null or not public.can_manage_company(company) then raise exception 'Company manager required'; end if;
 select count(distinct x) into supplied from unnest(p_skill_slugs) x;
 if supplied>20 then raise exception 'Choose at most 20 skills'; end if;
 select count(*) into found_skills from public.skills where slug=any(p_skill_slugs);
 if supplied<>found_skills then raise exception 'Unknown skill'; end if;
 select id,city into location,city_name from public.locations where slug=p_job->>'location_slug';
 select id into specialization from public.specializations where slug=p_job->>'specialization_slug';
 if location is null or specialization is null then raise exception 'Choose a location and specialization'; end if;
 if p_job->>'opportunity_path'='paid_training' and coalesce((p_job->>'salary_min')::integer,0)<=0 then raise exception 'Specify the paid training allowance'; end if;
 insert into public.jobs(company_id,created_by,title,description,responsibilities,requirements,city,location_id,specialization_id,country_code,work_mode,employment_type,salary_min,salary_max,currency,status,published_at,opportunity_path,experience_required)
 values(company,auth.uid(),p_job->>'title',p_job->>'description',array(select jsonb_array_elements_text(p_job->'responsibilities')),array(select jsonb_array_elements_text(p_job->'requirements')),city_name,location,specialization,'JO',(p_job->>'work_mode')::public.work_mode,(p_job->>'employment_type')::public.employment_type,(p_job->>'salary_min')::integer,(p_job->>'salary_max')::integer,'JOD',case when (p_job->>'publish')::boolean then 'active'::public.job_status else 'draft'::public.job_status end,case when (p_job->>'publish')::boolean then now() else null end,p_job->>'opportunity_path',(p_job->>'experience_required')::boolean) returning id into job;
 insert into public.job_skills(job_id,skill_id,required)select job,id,true from public.skills where slug=any(p_skill_slugs);
 return job;
end; $$;
revoke all on function public.create_career_opportunity(jsonb,text[]) from public;
grant execute on function public.create_career_opportunity(jsonb,text[]) to authenticated;

notify pgrst,'reload schema';
commit;

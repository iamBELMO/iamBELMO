begin;
create table public.interview_availability(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),
 starts_at timestamptz not null,ends_at timestamptz not null,
 check(ends_at>starts_at and ends_at<=starts_at+interval '8 hours')
);
alter table public.interview_availability enable row level security;
revoke all on public.interview_availability from public,anon,authenticated;
create policy own_availability on public.interview_availability for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and starts_at>now() and starts_at<now()+interval '90 days');
create policy hiring_availability on public.interview_availability for select to authenticated using(exists(select 1 from public.applications a join public.jobs j on j.id=a.job_id where a.candidate_id=user_id and public.can_manage_company(j.company_id)));
grant select,insert,delete on public.interview_availability to authenticated;
create trigger account_activity_guard before insert or update or delete on public.interview_availability for each row execute function public.enforce_account_restriction();
alter table public.application_interviews add column proposed_at timestamptz;
alter table public.application_interviews add column proposal_state text check(proposal_state in ('pending','accepted','declined'));
create function public.interview_calendar() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(r order by r.starts_at),'[]') from (
 select i.id,i.application_id,i.starts_at,i.duration_minutes,i.location_type,i.location_text,i.status,i.candidate_response,i.proposed_at,i.proposal_state,
 j.title,c.name company,a.candidate_id,public.can_manage_company(j.company_id) can_manage
 from public.application_interviews i join public.applications a on a.id=i.application_id join public.jobs j on j.id=a.job_id join public.companies c on c.id=j.company_id
 where a.candidate_id=auth.uid() or public.can_manage_company(j.company_id)
 order by i.starts_at desc limit 200)r;
$$;
create function public.propose_interview_time(p_id uuid,p_time timestamptz,p_expected timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare i public.application_interviews;
begin
 select * into i from public.application_interviews where id=p_id for update;
 if not found or not exists(select 1 from public.applications where id=i.application_id and candidate_id=auth.uid()) then raise exception using errcode='42501',message='Interview participant required'; end if;
 if i.status<>'scheduled' or i.starts_at is distinct from p_expected then raise exception using errcode='PT409',message='Interview changed. Reload first'; end if;
 if p_time is null or p_time<=now() or p_time>now()+interval '90 days' then raise exception 'Choose a future time within 90 days'; end if;
 update public.application_interviews set proposed_at=p_time,proposal_state='pending' where id=p_id;
end; $$;
create function public.review_interview_time(p_id uuid,p_expected timestamptz,p_accept boolean) returns void language plpgsql security definer set search_path='' as $$
declare i public.application_interviews;
begin
 select * into i from public.application_interviews where id=p_id for update;
 if not found or not exists(select 1 from public.applications a join public.jobs j on j.id=a.job_id where a.id=i.application_id and public.can_manage_company(j.company_id)) then raise exception using errcode='42501',message='Hiring team required'; end if;
 if p_accept is null or i.status<>'scheduled' or i.proposal_state<>'pending' or i.proposed_at is distinct from p_expected then raise exception using errcode='PT409',message='Proposal changed. Reload first'; end if;
 if p_accept and i.proposed_at<=now() then raise exception 'Proposed time has passed'; end if;
 update public.application_interviews set starts_at=case when p_accept then proposed_at else starts_at end,
 proposal_state=case when p_accept then 'accepted' else 'declined' end,candidate_response=case when p_accept then 'accepted' else candidate_response end where id=p_id;
end; $$;
create table public.interview_reminders(interview_id uuid references public.application_interviews(id) on delete cascade,starts_at timestamptz,primary key(interview_id,starts_at));
alter table public.interview_reminders enable row level security;
revoke all on public.interview_reminders from public,anon,authenticated;
create function public.queue_interview_reminders() returns integer language plpgsql security definer set search_path='' as $$
declare total integer;
begin
 with added as (insert into public.interview_reminders select id,starts_at from public.application_interviews where status='scheduled' and candidate_response<>'declined' and starts_at>now() and starts_at<=now()+interval '24 hours' on conflict do nothing returning *)
 insert into public.notifications(user_id,type,title,body,data)
 select a.candidate_id,'application_update','Upcoming interview',r.starts_at::text,jsonb_build_object('interview_id',r.interview_id,'application_id',a.id)
 from added r join public.application_interviews i on i.id=r.interview_id join public.applications a on a.id=i.application_id;
 get diagnostics total=row_count; return total;
end; $$;
revoke all on function public.interview_calendar(),public.propose_interview_time(uuid,timestamptz,timestamptz),public.review_interview_time(uuid,timestamptz,boolean),public.queue_interview_reminders() from public,anon,authenticated;
grant execute on function public.interview_calendar(),public.propose_interview_time(uuid,timestamptz,timestamptz),public.review_interview_time(uuid,timestamptz,boolean) to authenticated;
grant execute on function public.queue_interview_reminders() to service_role;
commit;

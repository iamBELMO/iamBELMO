-- Secure email handoff for a real BMOX hiring relationship.
-- Auth emails stay outside public tables and are returned only to an authorized counterparty.

create or replace function public.get_application_contact_email(p_application_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select candidate.email
  from public.applications application
  join public.jobs job on job.id = application.job_id
  join auth.users candidate on candidate.id = application.candidate_id
  where application.id = p_application_id
    and public.can_manage_company(job.company_id)
    and candidate.email_confirmed_at is not null
  limit 1;
$$;

create or replace function public.get_job_contact_email(p_job_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select company_user.email
  from public.jobs job
  join public.applications application
    on application.job_id = job.id
   and application.candidate_id = auth.uid()
  join public.company_members member
    on member.company_id = job.company_id
   and member.role in ('owner', 'admin', 'recruiter')
  join auth.users company_user on company_user.id = member.user_id
  where job.id = p_job_id
    and company_user.email_confirmed_at is not null
  order by case member.role when 'owner' then 0 when 'admin' then 1 else 2 end,
           member.created_at
  limit 1;
$$;

revoke all on function public.get_application_contact_email(uuid) from public, anon;
revoke all on function public.get_job_contact_email(uuid) from public, anon;
grant execute on function public.get_application_contact_email(uuid) to authenticated;
grant execute on function public.get_job_contact_email(uuid) to authenticated;

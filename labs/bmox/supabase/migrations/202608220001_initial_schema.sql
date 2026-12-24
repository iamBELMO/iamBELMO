-- BMOX initial Supabase/PostgreSQL schema
-- Apply with the Supabase CLI only after reviewing environment-specific settings.

create extension if not exists pgcrypto;
create extension if not exists vector;

create type public.account_type as enum ('candidate', 'company', 'admin');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type public.project_status as enum ('draft', 'published', 'archived');
create type public.evidence_type as enum ('repository', 'live_demo', 'video', 'image', 'document', 'certificate');
create type public.work_mode as enum ('on_site', 'hybrid', 'remote');
create type public.employment_type as enum ('full_time', 'part_time', 'internship', 'freelance', 'contract');
create type public.job_status as enum ('draft', 'active', 'paused', 'closed', 'archived');
create type public.application_stage as enum ('submitted', 'reviewing', 'shortlisted', 'interview', 'offer', 'hired', 'rejected', 'withdrawn');
create type public.company_role as enum ('owner', 'admin', 'recruiter', 'viewer');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  account_type public.account_type not null default 'candidate',
  full_name text not null default '',
  headline text,
  bio text,
  avatar_path text,
  city text,
  country_code char(2) not null default 'JO',
  is_discoverable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length check (char_length(full_name) <= 120),
  constraint profiles_headline_length check (char_length(headline) <= 180),
  constraint profiles_bio_length check (char_length(bio) <= 2000)
);

create table public.candidate_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  university text,
  degree text,
  graduation_year smallint,
  years_experience numeric(4,1) not null default 0,
  availability_date date,
  preferred_work_modes public.work_mode[] not null default '{}',
  preferred_employment_types public.employment_type[] not null default '{}',
  salary_min_jod integer,
  salary_max_jod integer,
  languages jsonb not null default '[]'::jsonb,
  proof_score numeric(5,2) not null default 0,
  profile_completion smallint not null default 0,
  updated_at timestamptz not null default now(),
  constraint candidate_graduation_year check (graduation_year between 1950 and 2200),
  constraint candidate_experience_nonnegative check (years_experience >= 0),
  constraint candidate_salary_order check (
    salary_min_jod is null or salary_max_jod is null or salary_min_jod <= salary_max_jod
  ),
  constraint candidate_proof_score_range check (proof_score between 0 and 100),
  constraint candidate_completion_range check (profile_completion between 0 and 100)
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  website_url text,
  logo_path text,
  city text,
  country_code char(2) not null default 'JO',
  verification_status public.verification_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_name_length check (char_length(name) between 2 and 160),
  constraint companies_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.company_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  category text,
  created_at timestamptz not null default now(),
  constraint skills_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.candidate_skills (
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  proficiency smallint not null default 1,
  years_experience numeric(4,1) not null default 0,
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_id),
  constraint candidate_skill_proficiency_range check (proficiency between 1 and 5),
  constraint candidate_skill_experience_nonnegative check (years_experience >= 0)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  title text not null,
  slug text not null,
  category text,
  summary text not null default '',
  problem text,
  solution text,
  contribution text,
  repository_url text,
  demo_url text,
  started_on date,
  completed_on date,
  status public.project_status not null default 'draft',
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug),
  constraint projects_title_length check (char_length(title) between 2 and 160),
  constraint projects_summary_length check (char_length(summary) <= 600),
  constraint projects_date_order check (started_on is null or completed_on is null or started_on <= completed_on)
);

create table public.project_skills (
  project_id uuid not null references public.projects(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  primary key (project_id, skill_id)
);

create table public.project_evidence (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  evidence_type public.evidence_type not null,
  label text not null,
  external_url text,
  storage_path text,
  metadata jsonb not null default '{}'::jsonb,
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint project_evidence_source check (external_url is not null or storage_path is not null)
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text not null default '',
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  city text,
  country_code char(2) not null default 'JO',
  work_mode public.work_mode not null,
  employment_type public.employment_type not null,
  salary_min integer,
  salary_max integer,
  currency char(3) not null default 'JOD',
  status public.job_status not null default 'draft',
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_title_length check (char_length(title) between 2 and 160),
  constraint jobs_salary_order check (salary_min is null or salary_max is null or salary_min <= salary_max)
);

create table public.job_skills (
  job_id uuid not null references public.jobs(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  required boolean not null default false,
  minimum_proficiency smallint,
  weight numeric(5,2) not null default 1,
  primary key (job_id, skill_id),
  constraint job_skill_proficiency_range check (minimum_proficiency is null or minimum_proficiency between 1 and 5),
  constraint job_skill_weight_positive check (weight > 0)
);

create table public.saved_jobs (
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  stage public.application_stage not null default 'submitted',
  cover_note text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_id),
  constraint applications_cover_note_length check (char_length(cover_note) <= 3000)
);

create table public.job_matches (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  overall_score numeric(5,2) not null,
  component_scores jsonb not null,
  explanation text not null,
  skill_gaps text[] not null default '{}',
  model_version text not null,
  generated_at timestamptz not null default now(),
  unique (job_id, candidate_id, model_version),
  constraint job_matches_score_range check (overall_score between 0 and 100)
);

create index profiles_discoverable_idx on public.profiles (is_discoverable) where is_discoverable;
create index projects_owner_status_idx on public.projects (owner_id, status);
create index jobs_company_status_idx on public.jobs (company_id, status);
create index jobs_discovery_idx on public.jobs (status, published_at desc) where status = 'active';
create index applications_candidate_idx on public.applications (candidate_id, submitted_at desc);
create index applications_job_stage_idx on public.applications (job_id, stage);
create index job_matches_candidate_score_idx on public.job_matches (candidate_id, overall_score desc);
create index job_matches_job_score_idx on public.job_matches (job_id, overall_score desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger candidate_profiles_set_updated_at before update on public.candidate_profiles
for each row execute function public.set_updated_at();
create trigger companies_set_updated_at before update on public.companies
for each row execute function public.set_updated_at();
create trigger candidate_skills_set_updated_at before update on public.candidate_skills
for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();
create trigger jobs_set_updated_at before update on public.jobs
for each row execute function public.set_updated_at();
create trigger applications_set_updated_at before update on public.applications
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.can_manage_company(target_company_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.company_members
    where company_id = target_company_id
      and user_id = auth.uid()
      and role in ('owner', 'admin', 'recruiter')
  );
$$;

create or replace function public.protect_company_verification()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.verification_status = 'pending';
      new.verified_at = null;
    else
      new.verification_status = old.verification_status;
      new.verified_at = old.verified_at;
    end if;
  end if;
  return new;
end;
$$;

create trigger companies_protect_verification
before insert or update on public.companies
for each row execute function public.protect_company_verification();

create or replace function public.protect_candidate_scores()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.proof_score = 0;
    else
      new.proof_score = old.proof_score;
    end if;
  end if;
  return new;
end;
$$;

create trigger candidate_profiles_protect_scores
before insert or update on public.candidate_profiles
for each row execute function public.protect_candidate_scores();

create or replace function public.protect_user_managed_system_fields()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    if tg_table_name = 'profiles' then
      if tg_op = 'INSERT' then
        new.account_type = 'candidate';
      else
        new.account_type = old.account_type;
      end if;
    else
      if tg_op = 'INSERT' then
        new.verification_status = 'unverified';
        new.verified_at = null;
      else
        new.verification_status = old.verification_status;
        new.verified_at = old.verified_at;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_account_type
before insert or update on public.profiles
for each row execute function public.protect_user_managed_system_fields();
create trigger candidate_skills_protect_verification
before insert or update on public.candidate_skills
for each row execute function public.protect_user_managed_system_fields();
create trigger projects_protect_verification
before insert or update on public.projects
for each row execute function public.protect_user_managed_system_fields();
create trigger project_evidence_protect_verification
before insert or update on public.project_evidence
for each row execute function public.protect_user_managed_system_fields();

alter table public.profiles enable row level security;
alter table public.candidate_profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.skills enable row level security;
alter table public.candidate_skills enable row level security;
alter table public.projects enable row level security;
alter table public.project_skills enable row level security;
alter table public.project_evidence enable row level security;
alter table public.jobs enable row level security;
alter table public.job_skills enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.applications enable row level security;
alter table public.job_matches enable row level security;

create policy "Profiles are visible to their owner or when discoverable"
on public.profiles for select to authenticated
using (id = auth.uid() or is_discoverable);
create policy "Users insert their own profile"
on public.profiles for insert to authenticated
with check (id = auth.uid());
create policy "Users update their own profile"
on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy "Candidate details follow profile visibility"
on public.candidate_profiles for select to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = user_id and p.is_discoverable)
);
create policy "Candidates create their own details"
on public.candidate_profiles for insert to authenticated
with check (user_id = auth.uid());
create policy "Candidates update their own details"
on public.candidate_profiles for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Companies are readable"
on public.companies for select to authenticated using (true);
create policy "Authenticated users create companies"
on public.companies for insert to authenticated with check (created_by = auth.uid());
create policy "Company managers update their company"
on public.companies for update to authenticated
using (public.can_manage_company(id)) with check (public.can_manage_company(id));

create policy "Users and managers read company memberships"
on public.company_members for select to authenticated
using (user_id = auth.uid() or public.can_manage_company(company_id));
create policy "Creators or managers add company memberships"
on public.company_members for insert to authenticated
with check (
  public.can_manage_company(company_id)
  or (
    user_id = auth.uid()
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.created_by = auth.uid()
    )
  )
);
create policy "Company managers update memberships"
on public.company_members for update to authenticated
using (public.can_manage_company(company_id)) with check (public.can_manage_company(company_id));
create policy "Company managers remove memberships"
on public.company_members for delete to authenticated
using (public.can_manage_company(company_id));

create policy "Skills are readable"
on public.skills for select to authenticated using (true);

create policy "Candidate skills follow profile visibility"
on public.candidate_skills for select to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = user_id and p.is_discoverable)
);
create policy "Candidates add their own skills"
on public.candidate_skills for insert to authenticated with check (user_id = auth.uid());
create policy "Candidates update their own skills"
on public.candidate_skills for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Candidates remove their own skills"
on public.candidate_skills for delete to authenticated using (user_id = auth.uid());

create policy "Published projects are readable"
on public.projects for select to authenticated
using (owner_id = auth.uid() or status = 'published');
create policy "Candidates create their own projects"
on public.projects for insert to authenticated with check (owner_id = auth.uid());
create policy "Candidates update their own projects"
on public.projects for update to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Candidates delete their own projects"
on public.projects for delete to authenticated using (owner_id = auth.uid());

create policy "Project skills follow project visibility"
on public.project_skills for select to authenticated
using (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or p.status = 'published')));
create policy "Project owners manage project skills"
on public.project_skills for all to authenticated
using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

create policy "Evidence follows project visibility"
on public.project_evidence for select to authenticated
using (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or p.status = 'published')));
create policy "Project owners manage evidence"
on public.project_evidence for all to authenticated
using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

create policy "Active jobs are readable"
on public.jobs for select to authenticated
using (status = 'active' or public.can_manage_company(company_id));
create policy "Company managers create jobs"
on public.jobs for insert to authenticated
with check (created_by = auth.uid() and public.can_manage_company(company_id));
create policy "Company managers update jobs"
on public.jobs for update to authenticated
using (public.can_manage_company(company_id)) with check (public.can_manage_company(company_id));
create policy "Company managers delete jobs"
on public.jobs for delete to authenticated using (public.can_manage_company(company_id));

create policy "Job skills follow job visibility"
on public.job_skills for select to authenticated
using (exists (select 1 from public.jobs j where j.id = job_id and (j.status = 'active' or public.can_manage_company(j.company_id))));
create policy "Company managers manage job skills"
on public.job_skills for all to authenticated
using (exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id)))
with check (exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id)));

create policy "Candidates read saved jobs"
on public.saved_jobs for select to authenticated using (user_id = auth.uid());
create policy "Candidates save jobs"
on public.saved_jobs for insert to authenticated with check (user_id = auth.uid());
create policy "Candidates remove saved jobs"
on public.saved_jobs for delete to authenticated using (user_id = auth.uid());

create policy "Candidates and hiring companies read applications"
on public.applications for select to authenticated
using (
  candidate_id = auth.uid()
  or exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id))
);
create policy "Candidates apply to active jobs"
on public.applications for insert to authenticated
with check (
  candidate_id = auth.uid()
  and stage = 'submitted'
  and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'active')
);
create policy "Hiring companies update application stages"
on public.applications for update to authenticated
using (exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id)))
with check (exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id)));

create policy "Candidates and hiring companies read matches"
on public.job_matches for select to authenticated
using (
  candidate_id = auth.uid()
  or exists (select 1 from public.jobs j where j.id = job_id and public.can_manage_company(j.company_id))
);

-- job_matches writes, verification decisions, and protected score updates are
-- intentionally reserved for trusted server-side processes using the service role.

-- Explicit Data API privileges. The project keeps automatic table exposure disabled,
-- so every client privilege is granted intentionally and RLS remains the final gate.
revoke all on all tables in schema public from anon, authenticated;

grant usage on schema public to authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

grant select, insert, update
on public.profiles, public.candidate_profiles, public.companies
to authenticated;

grant select
on public.skills, public.job_matches
to authenticated;

grant select, insert, update, delete
on public.company_members,
   public.candidate_skills,
   public.projects,
   public.project_skills,
   public.project_evidence,
   public.jobs,
   public.job_skills
to authenticated;

grant select, insert, delete
on public.saved_jobs
to authenticated;

grant select, insert, update
on public.applications
to authenticated;

revoke execute on function public.can_manage_company(uuid) from public;
grant execute on function public.can_manage_company(uuid)
to authenticated, service_role;

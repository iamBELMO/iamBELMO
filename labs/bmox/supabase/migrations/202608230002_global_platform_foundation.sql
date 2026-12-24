-- BMOX global platform foundation
-- Location intelligence, career taxonomy, CVs, experience, job alerts, and secure messaging.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'conversation_type') then
    create type public.conversation_type as enum ('job', 'direct', 'support');
  end if;
  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum (
      'job_match', 'application_update', 'message', 'profile_view', 'system'
    );
  end if;
end
$$;

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  country_code char(2) not null default 'JO',
  governorate text not null,
  governorate_ar text not null,
  city text not null,
  city_ar text not null,
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null,
  is_active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint locations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint locations_latitude_range check (latitude between -90 and 90),
  constraint locations_longitude_range check (longitude between -180 and 180)
);

insert into public.locations (
  slug, governorate, governorate_ar, city, city_ar, latitude, longitude, sort_order
)
values
  ('amman', 'Amman', 'عمّان', 'Amman', 'عمّان', 31.953949, 35.910635, 1),
  ('irbid', 'Irbid', 'إربد', 'Irbid', 'إربد', 32.556955, 35.847912, 2),
  ('zarqa', 'Zarqa', 'الزرقاء', 'Zarqa', 'الزرقاء', 32.072752, 36.088040, 3),
  ('aqaba', 'Aqaba', 'العقبة', 'Aqaba', 'العقبة', 29.532052, 35.006321, 4),
  ('salt', 'Balqa', 'البلقاء', 'Al-Salt', 'السلط', 32.039173, 35.727222, 5),
  ('madaba', 'Madaba', 'مادبا', 'Madaba', 'مادبا', 31.715992, 35.793923, 6),
  ('jerash', 'Jerash', 'جرش', 'Jerash', 'جرش', 32.274651, 35.896076, 7),
  ('ajloun', 'Ajloun', 'عجلون', 'Ajloun', 'عجلون', 32.333850, 35.752380, 8),
  ('mafraq', 'Mafraq', 'المفرق', 'Mafraq', 'المفرق', 32.342890, 36.208040, 9),
  ('karak', 'Karak', 'الكرك', 'Karak', 'الكرك', 31.185349, 35.704768, 10),
  ('tafilah', 'Tafilah', 'الطفيلة', 'Tafilah', 'الطفيلة', 30.837520, 35.604420, 11),
  ('maan', 'Ma''an', 'معان', 'Ma''an', 'معان', 30.194958, 35.734241, 12)
on conflict (slug) do update
set governorate = excluded.governorate,
    governorate_ar = excluded.governorate_ar,
    city = excluded.city,
    city_ar = excluded.city_ar,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    sort_order = excluded.sort_order;

create table if not exists public.career_fields (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_ar text not null,
  icon text not null default 'briefcase-outline',
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint career_fields_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

insert into public.career_fields (slug, name, name_ar, icon, sort_order)
values
  ('technology', 'Technology & Digital', 'التكنولوجيا والرقمنة', 'code-slash-outline', 1),
  ('engineering', 'Engineering', 'الهندسة', 'construct-outline', 2),
  ('business', 'Business & Management', 'الأعمال والإدارة', 'business-outline', 3),
  ('finance', 'Finance & Accounting', 'المالية والمحاسبة', 'calculator-outline', 4),
  ('marketing', 'Marketing & Media', 'التسويق والإعلام', 'megaphone-outline', 5),
  ('design', 'Design & Creative', 'التصميم والإبداع', 'color-palette-outline', 6),
  ('healthcare', 'Healthcare', 'الرعاية الصحية', 'medkit-outline', 7),
  ('education', 'Education & Research', 'التعليم والبحث', 'school-outline', 8),
  ('legal', 'Legal & Public Services', 'القانون والخدمات العامة', 'scale-outline', 9),
  ('operations', 'Operations & Skilled Work', 'العمليات والعمل المهني', 'settings-outline', 10)
on conflict (slug) do update
set name = excluded.name,
    name_ar = excluded.name_ar,
    icon = excluded.icon,
    sort_order = excluded.sort_order;

create table if not exists public.specializations (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.career_fields(id) on delete cascade,
  slug text not null unique,
  name text not null,
  name_ar text not null,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint specializations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

with specialization_seed(field_slug, slug, name, name_ar, sort_order) as (
  values
    ('technology', 'artificial-intelligence', 'Artificial Intelligence', 'الذكاء الاصطناعي', 1),
    ('technology', 'machine-learning', 'Machine Learning', 'تعلم الآلة', 2),
    ('technology', 'data-science', 'Data Science', 'علم البيانات', 3),
    ('technology', 'computer-science', 'Computer Science', 'علوم الحاسوب', 4),
    ('technology', 'software-engineering', 'Software Engineering', 'هندسة البرمجيات', 5),
    ('technology', 'cybersecurity', 'Cybersecurity', 'الأمن السيبراني', 6),
    ('technology', 'cloud-devops', 'Cloud & DevOps', 'الحوسبة السحابية وDevOps', 7),
    ('technology', 'web-development', 'Web Development', 'تطوير الويب', 8),
    ('technology', 'mobile-development', 'Mobile Development', 'تطوير تطبيقات الهاتف', 9),
    ('technology', 'network-engineering', 'Network Engineering', 'هندسة الشبكات', 10),
    ('technology', 'it-support', 'IT Support', 'الدعم الفني', 11),
    ('technology', 'quality-assurance', 'Software Quality Assurance', 'ضمان جودة البرمجيات', 12),
    ('technology', 'database-administration', 'Database Administration', 'إدارة قواعد البيانات', 13),
    ('technology', 'game-development', 'Game Development', 'تطوير الألعاب', 14),
    ('engineering', 'robotics-automation', 'Robotics & Automation', 'الروبوتات والأتمتة', 1),
    ('engineering', 'mechatronics-engineering', 'Mechatronics Engineering', 'هندسة الميكاترونكس', 2),
    ('engineering', 'electrical-engineering', 'Electrical Engineering', 'الهندسة الكهربائية', 3),
    ('engineering', 'mechanical-engineering', 'Mechanical Engineering', 'الهندسة الميكانيكية', 4),
    ('engineering', 'civil-engineering', 'Civil Engineering', 'الهندسة المدنية', 5),
    ('engineering', 'industrial-engineering', 'Industrial Engineering', 'الهندسة الصناعية', 6),
    ('engineering', 'architecture', 'Architecture', 'الهندسة المعمارية', 7),
    ('engineering', 'renewable-energy', 'Renewable Energy Engineering', 'هندسة الطاقة المتجددة', 8),
    ('engineering', 'biomedical-engineering', 'Biomedical Engineering', 'الهندسة الطبية الحيوية', 9),
    ('engineering', 'chemical-engineering', 'Chemical Engineering', 'الهندسة الكيميائية', 10),
    ('business', 'business-administration', 'Business Administration', 'إدارة الأعمال', 1),
    ('business', 'human-resources', 'Human Resources', 'الموارد البشرية', 2),
    ('business', 'project-management', 'Project Management', 'إدارة المشاريع', 3),
    ('business', 'product-management', 'Product Management', 'إدارة المنتجات', 4),
    ('business', 'supply-chain', 'Supply Chain & Logistics', 'سلاسل التوريد والخدمات اللوجستية', 5),
    ('business', 'sales-business-development', 'Sales & Business Development', 'المبيعات وتطوير الأعمال', 6),
    ('business', 'entrepreneurship', 'Entrepreneurship', 'ريادة الأعمال', 7),
    ('finance', 'accounting', 'Accounting', 'المحاسبة', 1),
    ('finance', 'financial-analysis', 'Financial Analysis', 'التحليل المالي', 2),
    ('finance', 'banking', 'Banking', 'الخدمات المصرفية', 3),
    ('finance', 'fintech', 'Financial Technology', 'التكنولوجيا المالية', 4),
    ('finance', 'audit-tax', 'Audit & Tax', 'التدقيق والضرائب', 5),
    ('marketing', 'digital-marketing', 'Digital Marketing', 'التسويق الرقمي', 1),
    ('marketing', 'content-strategy', 'Content Strategy', 'استراتيجية المحتوى', 2),
    ('marketing', 'public-relations', 'Public Relations', 'العلاقات العامة', 3),
    ('marketing', 'market-research', 'Market Research', 'أبحاث السوق', 4),
    ('marketing', 'social-media', 'Social Media', 'إدارة منصات التواصل', 5),
    ('design', 'ui-ux-design', 'UI/UX Design', 'تصميم تجربة وواجهة المستخدم', 1),
    ('design', 'graphic-design', 'Graphic Design', 'التصميم الجرافيكي', 2),
    ('design', 'motion-design', 'Motion & Video Design', 'الموشن وتصميم الفيديو', 3),
    ('design', 'product-design', 'Product Design', 'تصميم المنتجات', 4),
    ('healthcare', 'medicine', 'Medicine', 'الطب', 1),
    ('healthcare', 'nursing', 'Nursing', 'التمريض', 2),
    ('healthcare', 'pharmacy', 'Pharmacy', 'الصيدلة', 3),
    ('healthcare', 'medical-laboratory', 'Medical Laboratory', 'المختبرات الطبية', 4),
    ('healthcare', 'physiotherapy', 'Physiotherapy', 'العلاج الطبيعي', 5),
    ('healthcare', 'public-health', 'Public Health', 'الصحة العامة', 6),
    ('education', 'teaching', 'Teaching', 'التدريس', 1),
    ('education', 'instructional-design', 'Instructional Design', 'التصميم التعليمي', 2),
    ('education', 'academic-research', 'Academic Research', 'البحث الأكاديمي', 3),
    ('education', 'e-learning', 'E-learning', 'التعليم الإلكتروني', 4),
    ('legal', 'law', 'Law', 'القانون', 1),
    ('legal', 'public-policy', 'Public Policy', 'السياسات العامة', 2),
    ('legal', 'nonprofit-development', 'Nonprofit & Development', 'المنظمات والتنمية', 3),
    ('operations', 'customer-service', 'Customer Service', 'خدمة العملاء', 1),
    ('operations', 'hospitality-tourism', 'Hospitality & Tourism', 'الضيافة والسياحة', 2),
    ('operations', 'manufacturing', 'Manufacturing', 'التصنيع', 3),
    ('operations', 'maintenance-technician', 'Maintenance Technician', 'فني صيانة', 4),
    ('operations', 'electrician', 'Electrician', 'كهربائي', 5),
    ('operations', 'administration', 'Administration', 'الإدارة المكتبية', 6)
)
insert into public.specializations (field_id, slug, name, name_ar, sort_order)
select f.id, s.slug, s.name, s.name_ar, s.sort_order
from specialization_seed s
join public.career_fields f on f.slug = s.field_slug
on conflict (slug) do update
set field_id = excluded.field_id,
    name = excluded.name,
    name_ar = excluded.name_ar,
    sort_order = excluded.sort_order;

alter table public.candidate_profiles
  add column if not exists preferred_location_id uuid references public.locations(id) on delete set null,
  add column if not exists search_radius_km integer not null default 35,
  add column if not exists willing_to_relocate boolean not null default false,
  add column if not exists job_alerts_enabled boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'candidate_search_radius_range'
  ) then
    alter table public.candidate_profiles
      add constraint candidate_search_radius_range check (search_radius_km between 5 and 500);
  end if;
end
$$;

alter table public.companies
  add column if not exists industry_field_id uuid references public.career_fields(id) on delete set null,
  add column if not exists employee_count_range text;

alter table public.jobs
  add column if not exists location_id uuid references public.locations(id) on delete set null,
  add column if not exists specialization_id uuid references public.specializations(id) on delete set null,
  add column if not exists translation_status text not null default 'none';

create table if not exists public.candidate_specializations (
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  specialization_id uuid not null references public.specializations(id) on delete restrict,
  is_primary boolean not null default false,
  years_experience numeric(4,1) not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, specialization_id),
  constraint candidate_specialization_experience_nonnegative check (years_experience >= 0)
);

create unique index if not exists candidate_one_primary_specialization_idx
on public.candidate_specializations (user_id)
where is_primary;

create table if not exists public.candidate_resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  label text not null default 'Primary CV',
  is_primary boolean not null default true,
  uploaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_resume_size_range check (size_bytes > 0 and size_bytes <= 10485760),
  constraint candidate_resume_type check (
    mime_type in (
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  )
);

create unique index if not exists candidate_one_primary_resume_idx
on public.candidate_resumes (user_id)
where is_primary;

create table if not exists public.work_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  job_title text not null,
  company_name text not null,
  location_text text,
  employment_type public.employment_type,
  started_on date not null,
  ended_on date,
  is_current boolean not null default false,
  description text not null default '',
  highlights text[] not null default '{}',
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_experience_title_length check (char_length(job_title) between 2 and 160),
  constraint work_experience_company_length check (char_length(company_name) between 2 and 160),
  constraint work_experience_description_length check (char_length(description) <= 3000),
  constraint work_experience_date_order check (
    ended_on is null or started_on <= ended_on
  ),
  constraint work_experience_current_end check (not is_current or ended_on is null)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
on public.notifications (user_id, created_at desc);

create table if not exists public.job_alert_deliveries (
  job_id uuid not null references public.jobs(id) on delete cascade,
  user_id uuid not null references public.candidate_profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, user_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type public.conversation_type not null default 'direct',
  job_id uuid references public.jobs(id) on delete set null,
  candidate_id uuid references public.candidate_profiles(user_id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists conversations_job_candidate_idx
on public.conversations (job_id, candidate_id)
where job_id is not null and candidate_id is not null and type = 'job';

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  body text not null,
  translations jsonb not null default '{}'::jsonb,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint message_body_length check (char_length(body) between 1 and 5000)
);

create index if not exists messages_conversation_created_idx
on public.messages (conversation_id, created_at);

create table if not exists public.job_translations (
  job_id uuid not null references public.jobs(id) on delete cascade,
  locale text not null,
  title text not null,
  description text not null,
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  source_updated_at timestamptz not null,
  generated_at timestamptz not null default now(),
  primary key (job_id, locale),
  constraint job_translation_locale check (locale in ('ar', 'en'))
);

create or replace function public.set_primary_resume()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_primary then
    update public.candidate_resumes
    set is_primary = false
    where user_id = new.user_id
      and id <> new.id
      and is_primary;
  end if;
  return new;
end;
$$;

drop trigger if exists candidate_resumes_set_primary on public.candidate_resumes;
create trigger candidate_resumes_set_primary
before insert or update of is_primary on public.candidate_resumes
for each row execute function public.set_primary_resume();

drop trigger if exists candidate_resumes_set_updated_at on public.candidate_resumes;
create trigger candidate_resumes_set_updated_at
before update on public.candidate_resumes
for each row execute function public.set_updated_at();

drop trigger if exists work_experiences_set_updated_at on public.work_experiences;
create trigger work_experiences_set_updated_at
before update on public.work_experiences
for each row execute function public.set_updated_at();

drop trigger if exists work_experiences_protect_verification on public.work_experiences;
create trigger work_experiences_protect_verification
before insert or update on public.work_experiences
for each row execute function public.protect_user_managed_system_fields();

create or replace function public.distance_km(
  first_lat numeric,
  first_lng numeric,
  second_lat numeric,
  second_lng numeric
)
returns numeric
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when first_lat is null or first_lng is null or second_lat is null or second_lng is null then null
    else round((
      6371 * 2 * asin(sqrt(
        power(sin(radians((second_lat - first_lat)::double precision) / 2), 2)
        + cos(radians(first_lat::double precision))
        * cos(radians(second_lat::double precision))
        * power(sin(radians((second_lng - first_lng)::double precision) / 2), 2)
      ))
    )::numeric, 1)
  end;
$$;

create or replace function public.save_candidate_career_preferences(
  p_location_slug text,
  p_radius_km integer,
  p_specialization_slugs text[],
  p_primary_specialization_slug text,
  p_willing_to_relocate boolean,
  p_job_alerts_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  selected_location_id uuid;
  requested_count integer;
  valid_count integer;
begin
  if current_user_id is null then
    raise exception 'Authentication is required.';
  end if;

  select id into selected_location_id
  from public.locations
  where slug = p_location_slug and is_active;

  if selected_location_id is null then
    raise exception 'Choose a valid location.';
  end if;

  if p_radius_km is null or p_radius_km < 5 or p_radius_km > 500 then
    raise exception 'Search radius must be between 5 and 500 km.';
  end if;

  requested_count := cardinality(coalesce(p_specialization_slugs, '{}'::text[]));
  if requested_count < 1 or requested_count > 5 then
    raise exception 'Choose between 1 and 5 specializations.';
  end if;

  select count(*) into valid_count
  from public.specializations
  where slug = any(p_specialization_slugs);

  if valid_count <> requested_count
     or not (p_primary_specialization_slug = any(p_specialization_slugs)) then
    raise exception 'One or more specializations are invalid or duplicated.';
  end if;

  update public.candidate_profiles
  set preferred_location_id = selected_location_id,
      search_radius_km = p_radius_km,
      willing_to_relocate = coalesce(p_willing_to_relocate, false),
      job_alerts_enabled = coalesce(p_job_alerts_enabled, true),
      profile_completion = greatest(profile_completion, 85)
  where user_id = current_user_id;

  if not found then
    raise exception 'A candidate profile is required.';
  end if;

  update public.profiles
  set city = (select city from public.locations where id = selected_location_id)
  where id = current_user_id;

  delete from public.candidate_specializations where user_id = current_user_id;

  insert into public.candidate_specializations (user_id, specialization_id, is_primary)
  select current_user_id, id, slug = p_primary_specialization_slug
  from public.specializations
  where slug = any(p_specialization_slugs);
end;
$$;

create or replace function public.get_my_career_preferences()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'location_slug', l.slug,
    'radius_km', cp.search_radius_km,
    'willing_to_relocate', cp.willing_to_relocate,
    'job_alerts_enabled', cp.job_alerts_enabled,
    'specialization_slugs', coalesce((
      select jsonb_agg(s.slug order by cs.is_primary desc, s.name)
      from public.candidate_specializations cs
      join public.specializations s on s.id = cs.specialization_id
      where cs.user_id = cp.user_id
    ), '[]'::jsonb),
    'primary_specialization_slug', (
      select s.slug
      from public.candidate_specializations cs
      join public.specializations s on s.id = cs.specialization_id
      where cs.user_id = cp.user_id and cs.is_primary
      limit 1
    )
  )
  from public.candidate_profiles cp
  left join public.locations l on l.id = cp.preferred_location_id
  where cp.user_id = auth.uid();
$$;

create or replace function public.create_company_workspace(
  p_name text,
  p_description text,
  p_website_url text,
  p_city_slug text,
  p_industry_field_slug text,
  p_employee_count_range text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  created_company_id uuid;
  base_slug text;
  final_slug text;
  selected_city text;
  selected_field_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication is required.';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = current_user_id and account_type in ('company', 'admin')
  ) then
    raise exception 'A company account is required.';
  end if;

  if char_length(btrim(coalesce(p_name, ''))) < 2 then
    raise exception 'Enter a valid company name.';
  end if;

  select city into selected_city from public.locations where slug = p_city_slug and is_active;
  select id into selected_field_id from public.career_fields where slug = p_industry_field_slug;
  if selected_city is null or selected_field_id is null then
    raise exception 'Choose a valid location and industry.';
  end if;

  base_slug := trim(both '-' from regexp_replace(lower(btrim(p_name)), '[^a-z0-9]+', '-', 'g'));
  if char_length(base_slug) < 2 then
    base_slug := 'company';
  end if;
  final_slug := base_slug;
  while exists (select 1 from public.companies where slug = final_slug) loop
    final_slug := base_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  end loop;

  insert into public.companies (
    created_by, name, slug, description, website_url, city, country_code,
    industry_field_id, employee_count_range
  ) values (
    current_user_id,
    left(btrim(p_name), 160),
    final_slug,
    nullif(left(btrim(coalesce(p_description, '')), 3000), ''),
    nullif(left(btrim(coalesce(p_website_url, '')), 500), ''),
    selected_city,
    'JO',
    selected_field_id,
    nullif(left(btrim(coalesce(p_employee_count_range, '')), 40), '')
  ) returning id into created_company_id;

  insert into public.company_members (company_id, user_id, role)
  values (created_company_id, current_user_id, 'owner')
  on conflict (company_id, user_id) do update set role = 'owner';

  return created_company_id;
end;
$$;

create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation_id and user_id = auth.uid()
  );
$$;

create or replace function public.start_job_conversation(
  p_job_id uuid,
  p_candidate_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_candidate_id uuid;
  hiring_user_id uuid;
  target_conversation_id uuid;
  target_company_id uuid;
begin
  if current_user_id is null then raise exception 'Authentication is required.'; end if;

  select j.company_id, j.created_by into target_company_id, hiring_user_id
  from public.jobs j
  where j.id = p_job_id and (j.status = 'active' or public.can_manage_company(j.company_id));
  if target_company_id is null then raise exception 'This job is not available.'; end if;

  if exists (
    select 1 from public.profiles where id = current_user_id and account_type = 'candidate'
  ) then
    target_candidate_id := current_user_id;
  elsif public.can_manage_company(target_company_id) then
    target_candidate_id := p_candidate_id;
    hiring_user_id := current_user_id;
    if target_candidate_id is null or not exists (
      select 1 from public.profiles p
      where p.id = target_candidate_id and p.account_type = 'candidate'
        and (
          p.is_discoverable
          or exists (
            select 1 from public.applications a
            where a.job_id = p_job_id and a.candidate_id = target_candidate_id
          )
        )
    ) then
      raise exception 'Choose an eligible candidate.';
    end if;
  else
    raise exception 'You cannot start this conversation.';
  end if;

  select id into target_conversation_id
  from public.conversations
  where type = 'job' and job_id = p_job_id and candidate_id = target_candidate_id;

  if target_conversation_id is null then
    insert into public.conversations (type, job_id, candidate_id, created_by)
    values ('job', p_job_id, target_candidate_id, current_user_id)
    returning id into target_conversation_id;
  end if;

  insert into public.conversation_members (conversation_id, user_id)
  values
    (target_conversation_id, target_candidate_id),
    (target_conversation_id, hiring_user_id)
  on conflict (conversation_id, user_id) do nothing;

  return target_conversation_id;
end;
$$;

create or replace function public.start_direct_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_conversation_id uuid;
begin
  if current_user_id is null then raise exception 'Authentication is required.'; end if;
  if p_other_user_id is null or p_other_user_id = current_user_id then
    raise exception 'Choose another BMOX member.';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_other_user_id and is_discoverable
  ) then
    raise exception 'This member is not available for networking.';
  end if;

  select c.id into target_conversation_id
  from public.conversations c
  where c.type = 'direct'
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = c.id and cm.user_id = current_user_id
    )
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = c.id and cm.user_id = p_other_user_id
    )
    and (select count(*) from public.conversation_members cm where cm.conversation_id = c.id) = 2
  limit 1;

  if target_conversation_id is null then
    insert into public.conversations (type, created_by)
    values ('direct', current_user_id)
    returning id into target_conversation_id;

    insert into public.conversation_members (conversation_id, user_id)
    values
      (target_conversation_id, current_user_id),
      (target_conversation_id, p_other_user_id);
  end if;

  return target_conversation_id;
end;
$$;

create or replace function public.touch_conversation_from_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;

  insert into public.notifications (user_id, type, title, body, data)
  select cm.user_id,
         'message'::public.notification_type,
         'New BMOX message',
         left(new.body, 180),
         jsonb_build_object('conversation_id', new.conversation_id)
  from public.conversation_members cm
  where cm.conversation_id = new.conversation_id
    and cm.user_id <> new.sender_id;

  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_from_message();

create or replace function public.notify_relevant_candidates()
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

  insert into public.job_alert_deliveries (job_id, user_id)
  select new.id, cp.user_id
  from public.candidate_profiles cp
  where cp.job_alerts_enabled
    and (
      new.specialization_id is null
      or exists (
        select 1 from public.candidate_specializations cs
        where cs.user_id = cp.user_id and cs.specialization_id = new.specialization_id
      )
    )
    and (
      new.work_mode = 'remote'
      or cp.willing_to_relocate
      or cp.preferred_location_id is null
      or new.location_id is null
      or public.distance_km(
        (select latitude from public.locations where id = cp.preferred_location_id),
        (select longitude from public.locations where id = cp.preferred_location_id),
        (select latitude from public.locations where id = new.location_id),
        (select longitude from public.locations where id = new.location_id)
      ) <= cp.search_radius_km
    )
  on conflict (job_id, user_id) do nothing;

  insert into public.notifications (user_id, type, title, body, data)
  select d.user_id,
         'job_match'::public.notification_type,
         'A new role matches your career preferences',
         new.title || case when new.city is not null then ' · ' || new.city else '' end,
         jsonb_build_object('job_id', new.id)
  from public.job_alert_deliveries d
  where d.job_id = new.id
    and not exists (
      select 1 from public.notifications n
      where n.user_id = d.user_id
        and n.type = 'job_match'
        and n.data ->> 'job_id' = new.id::text
    );

  return new;
end;
$$;

drop trigger if exists jobs_notify_relevant_candidates on public.jobs;
create trigger jobs_notify_relevant_candidates
after insert or update of status on public.jobs
for each row execute function public.notify_relevant_candidates();

alter table public.locations enable row level security;
alter table public.career_fields enable row level security;
alter table public.specializations enable row level security;
alter table public.candidate_specializations enable row level security;
alter table public.candidate_resumes enable row level security;
alter table public.work_experiences enable row level security;
alter table public.notifications enable row level security;
alter table public.job_alert_deliveries enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.job_translations enable row level security;

drop policy if exists "Locations are readable" on public.locations;
create policy "Locations are readable" on public.locations
for select to authenticated using (is_active);

drop policy if exists "Career fields are readable" on public.career_fields;
create policy "Career fields are readable" on public.career_fields
for select to authenticated using (true);

drop policy if exists "Specializations are readable" on public.specializations;
create policy "Specializations are readable" on public.specializations
for select to authenticated using (true);

drop policy if exists "Candidate specializations follow profile visibility" on public.candidate_specializations;
create policy "Candidate specializations follow profile visibility"
on public.candidate_specializations for select to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = user_id and p.is_discoverable)
);
drop policy if exists "Candidates manage their specializations" on public.candidate_specializations;
create policy "Candidates manage their specializations"
on public.candidate_specializations for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Candidates and hiring teams read permitted resumes" on public.candidate_resumes;
create policy "Candidates and hiring teams read permitted resumes"
on public.candidate_resumes for select to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1
    from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.candidate_id = user_id and public.can_manage_company(j.company_id)
  )
);
drop policy if exists "Candidates create their resumes" on public.candidate_resumes;
create policy "Candidates create their resumes"
on public.candidate_resumes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Candidates update their resumes" on public.candidate_resumes;
create policy "Candidates update their resumes"
on public.candidate_resumes for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Candidates delete their resumes" on public.candidate_resumes;
create policy "Candidates delete their resumes"
on public.candidate_resumes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Experience follows profile visibility" on public.work_experiences;
create policy "Experience follows profile visibility"
on public.work_experiences for select to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = user_id and p.is_discoverable)
);
drop policy if exists "Candidates manage their experience" on public.work_experiences;
create policy "Candidates manage their experience"
on public.work_experiences for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Users read their notifications" on public.notifications;
create policy "Users read their notifications" on public.notifications
for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users update their notifications" on public.notifications;
create policy "Users update their notifications" on public.notifications
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Candidates read alert deliveries" on public.job_alert_deliveries;
create policy "Candidates read alert deliveries" on public.job_alert_deliveries
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Members read conversations" on public.conversations;
create policy "Members read conversations" on public.conversations
for select to authenticated using (public.is_conversation_member(id));

drop policy if exists "Members read conversation membership" on public.conversation_members;
create policy "Members read conversation membership" on public.conversation_members
for select to authenticated using (public.is_conversation_member(conversation_id));

drop policy if exists "Members read messages" on public.messages;
create policy "Members read messages" on public.messages
for select to authenticated using (public.is_conversation_member(conversation_id));
drop policy if exists "Members send messages" on public.messages;
create policy "Members send messages" on public.messages
for insert to authenticated
with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
drop policy if exists "Senders edit their messages" on public.messages;
create policy "Senders edit their messages" on public.messages
for update to authenticated
using (sender_id = auth.uid()) with check (sender_id = auth.uid());

drop policy if exists "Job translations follow job visibility" on public.job_translations;
create policy "Job translations follow job visibility" on public.job_translations
for select to authenticated
using (
  exists (
    select 1 from public.jobs j
    where j.id = job_id and (j.status = 'active' or public.can_manage_company(j.company_id))
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-resumes',
  'candidate-resumes',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Candidates upload their resume files" on storage.objects;
create policy "Candidates upload their resume files" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'candidate-resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Candidates and hiring teams read permitted resume files" on storage.objects;
create policy "Candidates and hiring teams read permitted resume files" on storage.objects
for select to authenticated
using (
  bucket_id = 'candidate-resumes'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.applications a
      join public.jobs j on j.id = a.job_id
      where a.candidate_id::text = (storage.foldername(name))[1]
        and public.can_manage_company(j.company_id)
    )
  )
);

drop policy if exists "Candidates update their resume files" on storage.objects;
create policy "Candidates update their resume files" on storage.objects
for update to authenticated
using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Candidates delete their resume files" on storage.objects;
create policy "Candidates delete their resume files" on storage.objects
for delete to authenticated
using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);

revoke all on public.locations,
  public.career_fields,
  public.specializations,
  public.candidate_specializations,
  public.candidate_resumes,
  public.work_experiences,
  public.notifications,
  public.job_alert_deliveries,
  public.conversations,
  public.conversation_members,
  public.messages,
  public.job_translations
from anon, authenticated;

grant select on public.locations, public.career_fields, public.specializations to authenticated;
grant select, insert, update, delete
on public.candidate_specializations, public.candidate_resumes, public.work_experiences
to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.job_alert_deliveries, public.conversations, public.conversation_members to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select on public.job_translations to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;

revoke all on function public.distance_km(numeric, numeric, numeric, numeric) from public;
revoke all on function public.save_candidate_career_preferences(text, integer, text[], text, boolean, boolean) from public;
revoke all on function public.get_my_career_preferences() from public;
revoke all on function public.create_company_workspace(text, text, text, text, text, text) from public;
revoke all on function public.is_conversation_member(uuid) from public;
revoke all on function public.start_job_conversation(uuid, uuid) from public;
revoke all on function public.start_direct_conversation(uuid) from public;

grant execute on function public.distance_km(numeric, numeric, numeric, numeric)
to authenticated, service_role;
grant execute on function public.save_candidate_career_preferences(text, integer, text[], text, boolean, boolean)
to authenticated, service_role;
grant execute on function public.get_my_career_preferences()
to authenticated, service_role;
grant execute on function public.create_company_workspace(text, text, text, text, text, text)
to authenticated, service_role;
grant execute on function public.is_conversation_member(uuid)
to authenticated, service_role;
grant execute on function public.start_job_conversation(uuid, uuid)
to authenticated, service_role;
grant execute on function public.start_direct_conversation(uuid)
to authenticated, service_role;

-- Supabase Realtime uses a publication for Postgres Changes.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;

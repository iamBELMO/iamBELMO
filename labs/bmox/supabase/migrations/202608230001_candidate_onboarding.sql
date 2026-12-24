-- BMOX candidate onboarding foundation
-- Seeds the controlled skill catalogue and exposes atomic, validated profile setup.

alter table public.candidate_profiles
add column if not exists onboarding_completed_at timestamptz;

insert into public.candidate_profiles (user_id)
select id
from public.profiles
where account_type = 'candidate'
on conflict (user_id) do nothing;

insert into public.skills (slug, name, category)
values
  ('python', 'Python', 'Programming'),
  ('javascript', 'JavaScript', 'Programming'),
  ('typescript', 'TypeScript', 'Programming'),
  ('java', 'Java', 'Programming'),
  ('cpp', 'C++', 'Programming'),
  ('csharp', 'C#', 'Programming'),
  ('sql', 'SQL', 'Data'),
  ('pytorch', 'PyTorch', 'Artificial Intelligence'),
  ('tensorflow', 'TensorFlow', 'Artificial Intelligence'),
  ('scikit-learn', 'scikit-learn', 'Artificial Intelligence'),
  ('computer-vision', 'Computer Vision', 'Artificial Intelligence'),
  ('nlp', 'Natural Language Processing', 'Artificial Intelligence'),
  ('llms', 'Large Language Models', 'Artificial Intelligence'),
  ('data-analysis', 'Data Analysis', 'Data'),
  ('ros2', 'ROS 2', 'Robotics'),
  ('robotics', 'Robotics', 'Robotics'),
  ('embedded-systems', 'Embedded Systems', 'Engineering'),
  ('linux', 'Linux', 'Engineering'),
  ('docker', 'Docker', 'Cloud & DevOps'),
  ('git', 'Git', 'Engineering'),
  ('fastapi', 'FastAPI', 'Backend'),
  ('react', 'React', 'Frontend'),
  ('react-native', 'React Native', 'Mobile'),
  ('nodejs', 'Node.js', 'Backend'),
  ('aws', 'AWS', 'Cloud & DevOps'),
  ('microsoft-excel', 'Microsoft Excel', 'Business'),
  ('power-bi', 'Power BI', 'Data'),
  ('accounting', 'Accounting', 'Business'),
  ('financial-analysis', 'Financial Analysis', 'Business'),
  ('project-management', 'Project Management', 'Business'),
  ('operations-management', 'Operations Management', 'Business'),
  ('sales', 'Sales', 'Business'),
  ('digital-marketing', 'Digital Marketing', 'Marketing'),
  ('human-resources', 'Human Resources', 'Business'),
  ('customer-service', 'Customer Service', 'Business'),
  ('autocad', 'AutoCAD', 'Engineering'),
  ('solidworks', 'SolidWorks', 'Engineering'),
  ('matlab', 'MATLAB', 'Engineering'),
  ('arduino', 'Arduino', 'Engineering'),
  ('plc', 'PLC Programming', 'Engineering'),
  ('circuit-design', 'Circuit Design', 'Engineering'),
  ('mechanical-design', 'Mechanical Design', 'Engineering'),
  ('civil-engineering', 'Civil Engineering', 'Engineering'),
  ('quality-assurance', 'Quality Assurance', 'Operations'),
  ('figma', 'Figma', 'Design'),
  ('ui-ux-design', 'UI/UX Design', 'Design'),
  ('graphic-design', 'Graphic Design', 'Design'),
  ('content-writing', 'Content Writing', 'Communication'),
  ('video-editing', 'Video Editing', 'Creative'),
  ('translation', 'Translation', 'Communication'),
  ('research', 'Research', 'Professional'),
  ('teaching', 'Teaching', 'Education'),
  ('curriculum-design', 'Curriculum Design', 'Education'),
  ('nursing-care', 'Nursing Care', 'Healthcare'),
  ('pharmacy-practice', 'Pharmacy Practice', 'Healthcare')
on conflict (slug) do update
set name = excluded.name,
    category = excluded.category;

create or replace function public.save_candidate_onboarding(
  p_full_name text,
  p_headline text,
  p_bio text,
  p_city text,
  p_university text,
  p_degree text,
  p_graduation_year smallint,
  p_years_experience numeric,
  p_work_modes public.work_mode[],
  p_employment_types public.employment_type[],
  p_skill_slugs text[],
  p_is_discoverable boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  requested_skill_count integer;
  valid_skill_count integer;
begin
  if current_user_id is null then
    raise exception 'Authentication is required.';
  end if;

  if char_length(btrim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Enter your full name.';
  end if;

  if char_length(btrim(coalesce(p_headline, ''))) < 5 then
    raise exception 'Add a professional headline.';
  end if;

  if char_length(btrim(coalesce(p_bio, ''))) < 40 then
    raise exception 'Your professional summary must contain at least 40 characters.';
  end if;

  if char_length(btrim(coalesce(p_city, ''))) < 2 then
    raise exception 'Choose your city.';
  end if;

  if char_length(btrim(coalesce(p_university, ''))) < 2
     or char_length(btrim(coalesce(p_degree, ''))) < 2 then
    raise exception 'Add your education details.';
  end if;

  if p_graduation_year is null or p_graduation_year < 1950 or p_graduation_year > 2200 then
    raise exception 'Enter a valid graduation year.';
  end if;

  if p_years_experience is null or p_years_experience < 0 or p_years_experience > 60 then
    raise exception 'Enter valid years of experience.';
  end if;

  if cardinality(coalesce(p_work_modes, '{}'::public.work_mode[])) = 0
     or cardinality(coalesce(p_employment_types, '{}'::public.employment_type[])) = 0 then
    raise exception 'Select at least one work preference.';
  end if;

  requested_skill_count := cardinality(coalesce(p_skill_slugs, '{}'::text[]));
  if requested_skill_count < 3 or requested_skill_count > 12 then
    raise exception 'Select between 3 and 12 skills.';
  end if;

  select count(*) into valid_skill_count
  from public.skills
  where slug = any(p_skill_slugs);

  if valid_skill_count <> requested_skill_count then
    raise exception 'One or more selected skills are invalid or duplicated.';
  end if;

  update public.profiles
  set full_name = left(btrim(p_full_name), 120),
      headline = left(btrim(p_headline), 180),
      bio = left(btrim(p_bio), 2000),
      city = left(btrim(p_city), 120),
      country_code = 'JO',
      is_discoverable = coalesce(p_is_discoverable, false)
  where id = current_user_id
    and account_type = 'candidate';

  if not found then
    raise exception 'A candidate account is required.';
  end if;

  update public.candidate_profiles
  set university = left(btrim(p_university), 180),
      degree = left(btrim(p_degree), 180),
      graduation_year = p_graduation_year,
      years_experience = p_years_experience,
      preferred_work_modes = p_work_modes,
      preferred_employment_types = p_employment_types,
      profile_completion = 80,
      onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where user_id = current_user_id;

  if not found then
    raise exception 'Candidate details are missing. Contact BMOX support.';
  end if;

  delete from public.candidate_skills
  where user_id = current_user_id;

  insert into public.candidate_skills (user_id, skill_id, proficiency)
  select current_user_id, id, 3
  from public.skills
  where slug = any(p_skill_slugs);
end;
$$;

create or replace function public.get_my_candidate_skill_slugs()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(s.slug order by s.name), '{}'::text[])
  from public.candidate_skills cs
  join public.skills s on s.id = cs.skill_id
  where cs.user_id = auth.uid();
$$;

revoke all on function public.save_candidate_onboarding(
  text, text, text, text, text, text, smallint, numeric,
  public.work_mode[], public.employment_type[], text[], boolean
) from public;
revoke all on function public.get_my_candidate_skill_slugs() from public;

grant execute on function public.save_candidate_onboarding(
  text, text, text, text, text, text, smallint, numeric,
  public.work_mode[], public.employment_type[], text[], boolean
) to authenticated, service_role;
grant execute on function public.get_my_candidate_skill_slugs() to authenticated, service_role;

revoke update on public.candidate_profiles from authenticated;
grant update (
  university,
  degree,
  graduation_year,
  years_experience,
  availability_date,
  preferred_work_modes,
  preferred_employment_types,
  salary_min_jod,
  salary_max_jod,
  languages
) on public.candidate_profiles to authenticated;

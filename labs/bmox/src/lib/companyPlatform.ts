import { supabase } from '@/lib/supabase';

export type CompanyWorkspace = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website_url: string | null;
  city: string | null;
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
  employee_count_range: string | null;
  industry_field_id: string | null;
  role: 'owner' | 'admin' | 'recruiter' | 'viewer';
};

export type CompanyJob = {
  id: string;
  title: string;
  city: string | null;
  work_mode: 'on_site' | 'hybrid' | 'remote';
  employment_type: 'full_time' | 'part_time' | 'internship' | 'freelance' | 'contract';
  status: 'draft' | 'active' | 'paused' | 'closed' | 'archived';
  published_at: string | null;
  applications: { count: number }[];
};

export type TalentProfile = {
  id: string;
  name: string;
  headline: string;
  city: string;
  proofScore: number;
  specializations: string[];
  specializationSlugs: string[];
  skills: string[];
};

export type ApplicationStage =
  | 'submitted'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'offer'
  | 'hired'
  | 'rejected'
  | 'withdrawn';


export type ApplicationNote = {
  id: string;
  application_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type ApplicationInterview = {
  id: string;
  application_id: string;
  created_by: string;
  starts_at: string;
  duration_minutes: number;
  location_type: 'video' | 'phone' | 'onsite';
  location_text: string | null;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
};

export type JobApplication = {
  id: string;
  candidateId: string;
  candidateName: string;
  headline: string;
  city: string;
  stage: ApplicationStage;
  coverNote: string | null;
  submittedAt: string;
  proofScore: number;
  resumeUrl: string | null;
};

export async function getMyCompanyWorkspace() {
  const { data, error } = await supabase
    .from('company_members')
    .select(
      'role, companies(id, name, slug, description, website_url, city, verification_status, employee_count_range, industry_field_id)',
    )
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data?.companies) return null;
  const company = data.companies as unknown as Omit<CompanyWorkspace, 'role'>;
  return { ...company, role: data.role } as CompanyWorkspace;
}

export async function createCompanyWorkspace(input: {
  name: string;
  description: string;
  websiteUrl: string;
  citySlug: string;
  industryFieldSlug: string;
  employeeCountRange: string;
}) {
  const { data, error } = await supabase.rpc('create_company_workspace', {
    p_name: input.name.trim(),
    p_description: input.description.trim(),
    p_website_url: input.websiteUrl.trim(),
    p_city_slug: input.citySlug,
    p_industry_field_slug: input.industryFieldSlug,
    p_employee_count_range: input.employeeCountRange,
  });
  if (error) throw error;
  return data as string;
}

export async function listCompanyJobs(companyId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select(
      'id, title, city, work_mode, employment_type, status, published_at, applications(count)',
    )
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as CompanyJob[];
}

export async function createCompanyJob(input: {
  companyId: string;
  userId: string;
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  locationSlug: string;
  specializationSlug: string;
  workMode: 'on_site' | 'hybrid' | 'remote';
  employmentType: 'full_time' | 'part_time' | 'internship' | 'freelance' | 'contract';
  salaryMin: number | null;
  salaryMax: number | null;
  publish: boolean;
  opportunityPath: import('@/lib/workspace').OpportunityPath;
  experienceRequired: boolean;
  skillSlugs: string[];
}) {
  const {data,error}=await supabase.rpc('create_career_opportunity',{
    p_job:{company_id:input.companyId,title:input.title.trim(),description:input.description.trim(),responsibilities:input.responsibilities,requirements:input.requirements,location_slug:input.locationSlug,specialization_slug:input.specializationSlug,work_mode:input.workMode,employment_type:input.employmentType,salary_min:input.salaryMin,salary_max:input.salaryMax,publish:input.publish,opportunity_path:input.opportunityPath,experience_required:input.experienceRequired},p_skill_slugs:input.skillSlugs,
  });
  if(error)throw error;
  return data as string;
}

export async function listJobApplications(jobId: string) {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, stage, cover_note, submitted_at, candidate_profiles!applications_candidate_id_fkey(proof_score, profiles!candidate_profiles_user_id_fkey(full_name, headline, city), candidate_resumes(file_url, is_primary))',
    )
    .eq('job_id', jobId)
    .order('submitted_at', { ascending: false });
  if (error) throw error;

  type Row = {
    id: string;
    candidate_id: string;
    stage: ApplicationStage;
    cover_note: string | null;
    submitted_at: string;
    candidate_profiles: {
      proof_score: number;
      profiles: { full_name: string; headline: string | null; city: string | null } | null;
      candidate_resumes: { file_url: string; is_primary: boolean }[];
    } | null;
  };

  return ((data ?? []) as unknown as Row[]).map<JobApplication>((row) => ({
    id: row.id,
    candidateId: row.candidate_id,
    candidateName: row.candidate_profiles?.profiles?.full_name ?? 'BMOX candidate',
    headline: row.candidate_profiles?.profiles?.headline ?? 'Candidate profile',
    city: row.candidate_profiles?.profiles?.city ?? 'Jordan',
    stage: row.stage,
    coverNote: row.cover_note,
    submittedAt: row.submitted_at,
    proofScore: Number(row.candidate_profiles?.proof_score ?? 0),
    resumeUrl:
      row.candidate_profiles?.candidate_resumes?.find((resume) => resume.is_primary)?.file_url ??
      row.candidate_profiles?.candidate_resumes?.[0]?.file_url ??
      null,
  }));
}

export async function updateApplicationStage(applicationId: string, stage: ApplicationStage) {
  const { error } = await supabase.from('applications').update({ stage }).eq('id', applicationId);
  if (error) throw error;
}


export async function listApplicationNotes(applicationId: string) {
  const { data, error } = await supabase
    .from('application_notes')
    .select('id, application_id, author_id, body, created_at')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ApplicationNote[];
}

export async function addApplicationNote(applicationId: string, authorId: string, body: string) {
  const clean = body.trim();
  if (!clean) throw new Error('Write a note first.');
  const { data, error } = await supabase
    .from('application_notes')
    .insert({ application_id: applicationId, author_id: authorId, body: clean })
    .select('id, application_id, author_id, body, created_at')
    .single();
  if (error) throw error;
  return data as ApplicationNote;
}

export async function listApplicationInterviews(applicationId: string) {
  const { data, error } = await supabase
    .from('application_interviews')
    .select('id, application_id, created_by, starts_at, duration_minutes, location_type, location_text, notes, status, created_at')
    .eq('application_id', applicationId)
    .order('starts_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ApplicationInterview[];
}

export async function scheduleApplicationInterview(input: {
  applicationId: string;
  createdBy: string;
  startsAt: string;
  durationMinutes?: number;
  locationType: ApplicationInterview['location_type'];
  locationText?: string;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('application_interviews')
    .insert({
      application_id: input.applicationId,
      created_by: input.createdBy,
      starts_at: input.startsAt,
      duration_minutes: input.durationMinutes ?? 30,
      location_type: input.locationType,
      location_text: input.locationText?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select('id, application_id, created_by, starts_at, duration_minutes, location_type, location_text, notes, status, created_at')
    .single();
  if (error) throw error;
  return data as ApplicationInterview;
}

export async function getApplicationContactEmail(applicationId: string) {
  const { data, error } = await supabase.rpc('get_application_contact_email', {
    p_application_id: applicationId,
  });
  if (error) throw error;
  if (!data) throw new Error('No verified contact email is available for this candidate.');
  return data as string;
}

export async function getJobContactEmail(jobId: string) {
  const { data, error } = await supabase.rpc('get_job_contact_email', { p_job_id: jobId });
  if (error) throw error;
  if (!data) throw new Error('Apply to this opportunity before contacting the company by email.');
  return data as string;
}

async function loadTalentPage(offset: number, pageSize: number) {
  const { data: profiles, error: profilesError } = await supabase.rpc(
    'get_discoverable_candidate_profiles',
  ).order('id', { ascending: true }).range(offset, offset + pageSize - 1);
  if (profilesError) throw profilesError;
  const limitedProfiles = profiles ?? [];
  const ids = limitedProfiles.map((profile: { id: string }) => profile.id);
  if (!ids.length) return [];

  const [{ data: tracks, error: tracksError }, { data: skillRows, error: skillsError }] =
    await Promise.all([
      supabase
        .from('candidate_specializations')
        .select('user_id, specializations(slug, name)')
        .in('user_id', ids),
      supabase
        .from('candidate_skills')
        .select('user_id, skills(name)')
        .in('user_id', ids),
    ]);
  if (tracksError) throw tracksError;
  if (skillsError) throw skillsError;

  type TrackRow = { user_id: string; specializations: { slug: string; name: string } | null };
  type SkillRow = { user_id: string; skills: { name: string } | null };
  const trackMap = new Map<string, { names: string[]; slugs: string[] }>();
  ((tracks ?? []) as unknown as TrackRow[]).forEach((row) => {
    if (!row.specializations) return;
    const current = trackMap.get(row.user_id) ?? { names: [], slugs: [] };
    current.names.push(row.specializations.name);
    current.slugs.push(row.specializations.slug);
    trackMap.set(row.user_id, current);
  });
  const skillMap = new Map<string, string[]>();
  ((skillRows ?? []) as unknown as SkillRow[]).forEach((row) => {
    if (!row.skills) return;
    skillMap.set(row.user_id, [...(skillMap.get(row.user_id) ?? []), row.skills.name]);
  });

  return (limitedProfiles as unknown as {
    id: string;
    full_name: string;
    headline: string | null;
    city: string | null;
    proof_score: number | string;
  }[])
    .map<TalentProfile>((profile) => ({
      id: profile.id,
      name: profile.full_name,
      headline: profile.headline ?? 'BMOX professional',
      city: profile.city ?? 'Jordan',
      proofScore: Number(profile.proof_score ?? 0),
      specializations: trackMap.get(profile.id)?.names ?? [],
      specializationSlugs: trackMap.get(profile.id)?.slugs ?? [],
      skills: skillMap.get(profile.id)?.slice(0, 5) ?? [],
    }))
    .sort((first, second) => second.proofScore - first.proofScore);
}


export async function listDiscoverableTalent(specializationSlug?: string) {
  const profiles = new Map<string, TalentProfile>();
  const pageSize = 50;
  for (let offset = 0; ; offset += pageSize) {
    const page = await loadTalentPage(offset, pageSize);
    page.forEach((person) => profiles.set(person.id, person));
    if (page.length < pageSize) break;
  }
  return [...profiles.values()].filter((person) => !specializationSlug || person.specializationSlugs.includes(specializationSlug))
    .sort((first, second) => second.proofScore - first.proofScore || first.id.localeCompare(second.id));
}

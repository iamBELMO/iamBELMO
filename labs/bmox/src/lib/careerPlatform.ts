import { JORDAN_LOCATIONS, locationBySlug, specializationBySlug } from '@/data/platform';
import { supabase } from '@/lib/supabase';
import type { Job } from '@/types';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File } from 'expo-file-system';

export type CareerPreferences = {
  location_slug: string | null;
  radius_km: number;
  willing_to_relocate: boolean;
  job_alerts_enabled: boolean;
  specialization_slugs: string[];
  primary_specialization_slug: string | null;
};

export const EMPTY_CAREER_PREFERENCES: CareerPreferences = {
  location_slug: null,
  radius_km: 35,
  willing_to_relocate: false,
  job_alerts_enabled: true,
  specialization_slugs: [],
  primary_specialization_slug: null,
};

export type CandidateResume = {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  label: string;
  is_primary: boolean;
  uploaded_at: string;
};

export type WorkExperience = {
  id: string;
  user_id: string;
  job_title: string;
  company_name: string;
  location_text: string | null;
  employment_type: 'full_time' | 'part_time' | 'internship' | 'freelance' | 'contract' | null;
  started_on: string;
  ended_on: string | null;
  is_current: boolean;
  description: string;
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
  created_at: string;
};

export type WorkExperienceInput = Omit<
  WorkExperience,
  'id' | 'user_id' | 'verification_status' | 'created_at'
>;

export type CandidateProject = {
  id: string;
  title: string;
  category: string | null;
  summary: string;
  repository_url: string | null;
  demo_url: string | null;
  status: 'draft' | 'published' | 'archived';
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected';
  created_at: string;
};

function normalizeCareerPreferences(value: unknown): CareerPreferences {
  if (!value || typeof value !== 'object') return EMPTY_CAREER_PREFERENCES;
  const row = value as Partial<CareerPreferences>;
  return {
    location_slug: typeof row.location_slug === 'string' ? row.location_slug : null,
    radius_km: typeof row.radius_km === 'number' ? row.radius_km : 35,
    willing_to_relocate: Boolean(row.willing_to_relocate),
    job_alerts_enabled: row.job_alerts_enabled !== false,
    specialization_slugs: Array.isArray(row.specialization_slugs)
      ? row.specialization_slugs.filter((item): item is string => typeof item === 'string')
      : [],
    primary_specialization_slug:
      typeof row.primary_specialization_slug === 'string'
        ? row.primary_specialization_slug
        : null,
  };
}

export async function getCareerPreferences() {
  const { data, error } = await supabase.rpc('get_my_career_preferences');
  if (error) throw error;
  return normalizeCareerPreferences(data);
}

export async function saveCareerPreferences(input: CareerPreferences) {
  const primary = input.primary_specialization_slug ?? input.specialization_slugs[0];
  const { error } = await supabase.rpc('save_candidate_career_preferences', {
    p_location_slug: input.location_slug,
    p_radius_km: input.radius_km,
    p_specialization_slugs: input.specialization_slugs,
    p_primary_specialization_slug: primary,
    p_willing_to_relocate: input.willing_to_relocate,
    p_job_alerts_enabled: input.job_alerts_enabled,
  });
  if (error) throw error;
}

export async function listCandidateResumes() {
  const { data, error } = await supabase
    .from('candidate_resumes')
    .select('id, user_id, file_name, storage_path, mime_type, size_bytes, label, is_primary, uploaded_at')
    .order('is_primary', { ascending: false })
    .order('uploaded_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CandidateResume[];
}

function extensionForAsset(asset: DocumentPickerAsset) {
  const raw = asset.name.split('.').pop()?.toLowerCase();
  if (raw === 'pdf' || raw === 'doc' || raw === 'docx') return raw;
  if (asset.mimeType === 'application/pdf') return 'pdf';
  if (asset.mimeType === 'application/msword') return 'doc';
  return 'docx';
}

function mimeTypeForAsset(asset: DocumentPickerAsset) {
  if (asset.mimeType) return asset.mimeType;
  const extension = extensionForAsset(asset);
  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'doc') return 'application/msword';
  return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
}

export async function uploadCandidateResume(userId: string, asset: DocumentPickerAsset) {
  const localFile = asset.file ? null : new File(asset.uri);
  const size = asset.size ?? asset.file?.size ?? localFile?.size ?? 0;
  if (size <= 0) throw new Error('BMOX could not read this file.');
  if (size > 10 * 1024 * 1024) throw new Error('Your CV must be 10 MB or smaller.');

  const mimeType = mimeTypeForAsset(asset);
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  if (!allowedTypes.includes(mimeType)) {
    throw new Error('Choose a PDF, DOC, or DOCX file.');
  }

  const extension = extensionForAsset(asset);
  const storagePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
  const bytes = asset.file ? await asset.file.arrayBuffer() : await localFile!.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from('candidate-resumes')
    .upload(storagePath, bytes, { contentType: mimeType, upsert: false });
  if (uploadError) throw uploadError;

  const { data, error: metadataError } = await supabase
    .from('candidate_resumes')
    .insert({
      user_id: userId,
      file_name: asset.name,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: size,
      label: 'Primary CV',
      is_primary: true,
    })
    .select('id, user_id, file_name, storage_path, mime_type, size_bytes, label, is_primary, uploaded_at')
    .single();

  if (metadataError) {
    await supabase.storage.from('candidate-resumes').remove([storagePath]);
    throw metadataError;
  }
  return data as CandidateResume;
}

export async function deleteCandidateResume(resume: CandidateResume) {
  const { error: storageError } = await supabase.storage
    .from('candidate-resumes')
    .remove([resume.storage_path]);
  if (storageError) throw storageError;
  const { error } = await supabase.from('candidate_resumes').delete().eq('id', resume.id);
  if (error) throw error;
}

export async function createResumeDownloadUrl(storagePath: string) {
  const { data, error } = await supabase.storage
    .from('candidate-resumes')
    .createSignedUrl(storagePath, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function listWorkExperiences() {
  const { data, error } = await supabase
    .from('work_experiences')
    .select(
      'id, user_id, job_title, company_name, location_text, employment_type, started_on, ended_on, is_current, description, verification_status, created_at',
    )
    .order('is_current', { ascending: false })
    .order('started_on', { ascending: false });
  if (error) throw error;
  return (data ?? []) as WorkExperience[];
}

export async function createWorkExperience(userId: string, input: WorkExperienceInput) {
  const { data, error } = await supabase
    .from('work_experiences')
    .insert({ ...input, user_id: userId })
    .select(
      'id, user_id, job_title, company_name, location_text, employment_type, started_on, ended_on, is_current, description, verification_status, created_at',
    )
    .single();
  if (error) throw error;
  return data as WorkExperience;
}

export async function deleteWorkExperience(id: string) {
  const { error } = await supabase.from('work_experiences').delete().eq('id', id);
  if (error) throw error;
}

export async function listCandidateProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, title, category, summary, repository_url, demo_url, status, verification_status, created_at',
    )
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CandidateProject[];
}

export async function createCandidateProject(
  userId: string,
  input: {
    title: string;
    category: string;
    summary: string;
    repositoryUrl: string;
    demoUrl: string;
    publish: boolean;
  },
) {
  const slugBase = input.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  const slug = `${slugBase || 'project'}-${Date.now().toString(36)}`;
  const { data, error } = await supabase
    .from('projects')
    .insert({
      owner_id: userId,
      title: input.title.trim(),
      slug,
      category: input.category.trim() || null,
      summary: input.summary.trim(),
      repository_url: input.repositoryUrl.trim() || null,
      demo_url: input.demoUrl.trim() || null,
      status: input.publish ? 'published' : 'draft',
    })
    .select(
      'id, title, category, summary, repository_url, demo_url, status, verification_status, created_at',
    )
    .single();
  if (error) throw error;
  return data as CandidateProject;
}

export async function deleteCandidateProject(id: string) {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
}

type MarketplaceJobRow = {
  id: string;
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  city: string | null;
  work_mode: 'on_site' | 'hybrid' | 'remote';
  employment_type: 'full_time' | 'part_time' | 'internship' | 'freelance' | 'contract';
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  published_at: string | null;
  opportunity_path: import('@/lib/workspace').OpportunityPath;
  experience_required: boolean | null;
  companies: { id: string; name: string; verification_status: string } | null;
  locations: { slug: string; latitude: number; longitude: number } | null;
  specializations: { slug: string; name: string } | null;
  job_skills: { skills: { name: string } | null }[];
};

const WORK_MODE_LABELS = { on_site: 'On-site', hybrid: 'Hybrid', remote: 'Remote' } as const;
const EMPLOYMENT_LABELS = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  internship: 'Internship',
  freelance: 'Freelance',
  contract: 'Contract',
} as const;

function salaryLabel(row: MarketplaceJobRow) {
  if (row.salary_min === null && row.salary_max === null) return 'Salary disclosed in process';
  const range = [row.salary_min, row.salary_max].filter((item) => item !== null).join('–');
  return `${row.currency} ${range}`;
}

function elapsedLabel(value: string | null) {
  if (!value) return 'Recently';
  const hours = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000));
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const JOB_FIELDS = 'id, title, description, responsibilities, requirements, city, work_mode, employment_type, salary_min, salary_max, currency, published_at, opportunity_path, experience_required, companies(id, name, verification_status), locations(slug, latitude, longitude), specializations(slug, name), job_skills(skills(name))';

function databaseJob(row: MarketplaceJobRow): Job {
  const company = row.companies?.name ?? 'BMOX Company';
    return {
      id: row.id,
      company,
      companyId: row.companies?.id,
      opportunityPath: row.opportunity_path,
      experienceRequired: row.experience_required,
      companyInitials: company
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join(''),
      companyColor: '#1A3D44',
      title: row.title,
      location: row.city ? `${row.city}, Jordan` : 'Jordan',
      locationSlug: row.locations?.slug,
      specializationSlug: row.specializations?.slug,
      workMode: WORK_MODE_LABELS[row.work_mode],
      type: EMPLOYMENT_LABELS[row.employment_type] as Job['type'],
      salary: salaryLabel(row),
      match: 0,
      posted: elapsedLabel(row.published_at),
      skills: (row.job_skills ?? [])
        .map((item) => item.skills?.name)
        .filter((item): item is string => Boolean(item))
,
      description: row.description,
      responsibilities: row.responsibilities ?? [],
      requirements: row.requirements ?? [],
      insight: 'Review the role requirements and company details before applying.',
      verified: row.companies?.verification_status === 'verified',
      source: 'database',
    };

}

export async function loadDatabaseJobsPage(offset = 0, pageSize = 100): Promise<Job[]> {
  const { data, error } = await supabase.from('jobs').select(JOB_FIELDS).eq('status', 'active')
    .order('published_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;
  return ((data ?? []) as unknown as MarketplaceJobRow[]).map(databaseJob);
}

export async function loadDatabaseJob(id: string): Promise<Job | null> {
  const { data, error } = await supabase.from('jobs').select(JOB_FIELDS).eq('id', id).eq('status', 'active').maybeSingle();
  if (error) throw error;
  return data ? databaseJob(data as unknown as MarketplaceJobRow) : null;
}

// Read all active pages so search is not silently limited to the first 100 roles.
// The public list contains no private candidate data. Abort failed loads atomically.
export async function loadDatabaseJobs(): Promise<Job[]> {
  const jobs = new Map<string, Job>();
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const page = await loadDatabaseJobsPage(offset, pageSize);
    page.forEach((job) => jobs.set(job.id, job));
    if (page.length < pageSize) return [...jobs.values()];
  }
}

function degreesToRadians(value: number) {
  return (value * Math.PI) / 180;
}

function distanceBetween(locationA: string, locationB: string) {
  const coordinates: Record<string, [number, number]> = {
    amman: [31.953949, 35.910635],
    irbid: [32.556955, 35.847912],
    zarqa: [32.072752, 36.08804],
    aqaba: [29.532052, 35.006321],
    salt: [32.039173, 35.727222],
    madaba: [31.715992, 35.793923],
    jerash: [32.274651, 35.896076],
    ajloun: [32.33385, 35.75238],
    mafraq: [32.34289, 36.20804],
    karak: [31.185349, 35.704768],
    tafilah: [30.83752, 35.60442],
    maan: [30.194958, 35.734241],
  };
  const first = coordinates[locationA];
  const second = coordinates[locationB];
  if (!first || !second) return null;
  const latitudeDelta = degreesToRadians(second[0] - first[0]);
  const longitudeDelta = degreesToRadians(second[1] - first[1]);
  const value =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(degreesToRadians(first[0])) *
      Math.cos(degreesToRadians(second[0])) *
      Math.sin(longitudeDelta / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value)));
}

export function rankJobsForPreferences(jobs: Job[], preferences: CareerPreferences) {
  return jobs
    .map((job) => {
      const distanceKm =
        preferences.location_slug && job.locationSlug
          ? distanceBetween(preferences.location_slug, job.locationSlug)
          : null;
      const specializationMatch =
        !job.specializationSlug ||
        preferences.specialization_slugs.length === 0 ||
        preferences.specialization_slugs.includes(job.specializationSlug);
      const nearEnough =
        job.workMode === 'Remote' ||
        preferences.willing_to_relocate ||
        distanceKm === null ||
        distanceKm <= preferences.radius_km;
      const locationScore =
        job.workMode === 'Remote'
          ? 12
          : distanceKm === null
            ? 4
            : Math.max(0, 14 - Math.min(14, distanceKm / 8));
      const match = Math.min(
        98,
        Math.round((specializationMatch ? 74 : 58) + locationScore + (nearEnough ? 7 : 0)),
      );
      return { ...job, distanceKm, match, source: job.source ?? ('preview' as const) };
    })
    .sort((first, second) => second.match - first.match);
}

export function describePreference(preferences: CareerPreferences, language: 'en' | 'ar') {
  const location = locationBySlug(preferences.location_slug);
  const specialization = specializationBySlug(preferences.primary_specialization_slug);
  if (language === 'ar') {
    return `${specialization?.nameAr ?? 'كل التخصصات'} · ${location?.nameAr ?? 'كل الأردن'} · ضمن ${preferences.radius_km} كم`;
  }
  return `${specialization?.name ?? 'All specializations'} · ${location?.name ?? 'All Jordan'} · within ${preferences.radius_km} km`;
}

export function defaultLocationSlug(city: string | null | undefined) {
  const normalized = city?.trim().toLowerCase();
  return JORDAN_LOCATIONS.find((item) => item.name.toLowerCase() === normalized)?.slug ?? 'amman';
}

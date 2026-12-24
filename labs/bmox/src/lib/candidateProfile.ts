import { supabase } from '@/lib/supabase';

export type WorkModeValue = 'on_site' | 'hybrid' | 'remote';
export type EmploymentTypeValue =
  | 'full_time'
  | 'part_time'
  | 'internship'
  | 'freelance'
  | 'contract';

export type CandidateOnboardingInput = {
  fullName: string;
  headline: string;
  bio: string;
  city: string;
  university: string;
  degree: string;
  graduationYear: number;
  yearsExperience: number;
  workModes: WorkModeValue[];
  employmentTypes: EmploymentTypeValue[];
  skillSlugs: string[];
  isDiscoverable: boolean;
};

export const CITY_OPTIONS = [
  'Amman',
  'Irbid',
  'Zarqa',
  'Aqaba',
  'Ajloun',
  'Jerash',
  'Madaba',
  'Mafraq',
  'Al-Salt',
  'Karak',
  "Ma'an",
  'Tafilah',
] as const;

export const WORK_MODE_OPTIONS: { label: string; value: WorkModeValue }[] = [
  { label: 'On-site', value: 'on_site' },
  { label: 'Hybrid', value: 'hybrid' },
  { label: 'Remote', value: 'remote' },
];

export const EMPLOYMENT_TYPE_OPTIONS: { label: string; value: EmploymentTypeValue }[] = [
  { label: 'Full-time', value: 'full_time' },
  { label: 'Internship', value: 'internship' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Freelance', value: 'freelance' },
  { label: 'Contract', value: 'contract' },
];

export { SKILL_OPTIONS } from '@/data/skills';

export async function getMyCandidateSkillSlugs() {
  const { data, error } = await supabase.rpc('get_my_candidate_skill_slugs');
  if (error) throw error;
  return Array.isArray(data) ? data.filter((item): item is string => typeof item === 'string') : [];
}

export async function saveCandidateOnboarding(input: CandidateOnboardingInput) {
  const { error } = await supabase.rpc('save_candidate_onboarding', {
    p_full_name: input.fullName.trim(),
    p_headline: input.headline.trim(),
    p_bio: input.bio.trim(),
    p_city: input.city.trim(),
    p_university: input.university.trim(),
    p_degree: input.degree.trim(),
    p_graduation_year: input.graduationYear,
    p_years_experience: input.yearsExperience,
    p_work_modes: input.workModes,
    p_employment_types: input.employmentTypes,
    p_skill_slugs: input.skillSlugs,
    p_is_discoverable: input.isDiscoverable,
  });

  if (error) throw error;
}

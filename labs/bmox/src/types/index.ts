export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export type Job = {
  id: string;
  company: string;
  companyId?: string;
  opportunityPath?: import('@/lib/workspace').OpportunityPath;
  experienceRequired?: boolean | null;
  companyInitials: string;
  companyColor: string;
  title: string;
  location: string;
  workMode: WorkMode;
  type: 'Full-time' | 'Internship' | 'Part-time' | 'Freelance' | 'Contract';
  salary: string;
  match: number;
  posted: string;
  skills: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  insight: string;
  verified: boolean;
  source?: 'database' | 'preview';
  locationSlug?: string;
  specializationSlug?: string;
  distanceKm?: number | null;
  titleAr?: string;
  descriptionAr?: string;
  responsibilitiesAr?: string[];
  requirementsAr?: string[];
};

export type Project = {
  id: string;
  title: string;
  category: string;
  year: string;
  description: string;
  skills: string[];
  proofCount: number;
  verified: boolean;
  accent: string;
};

export type Candidate = {
  id: string;
  name: string;
  initials: string;
  title: string;
  location: string;
  match: number;
  proofScore: number;
  skills: string[];
};

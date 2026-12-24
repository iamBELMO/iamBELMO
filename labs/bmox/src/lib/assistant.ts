import { supabase } from '@/lib/supabase';
import type { Job } from '@/types';

export type ConciergeReply = {
  answer: string;
  jobs: {
    id: string;
    title: string;
    company: string;
    city: string | null;
    work_mode: string;
    employment_type: string;
  }[];
};

export async function askCareerConcierge(message: string, language: 'en' | 'ar') {
  const { data, error } = await supabase.functions.invoke('career-concierge', {
    body: { mode: 'search', message: message.trim(), language },
  });
  if (error) throw error;
  if (!data || typeof data.answer !== 'string') {
    throw new Error('The career concierge returned an invalid response.');
  }
  return data as ConciergeReply;
}

export async function translateJob(job: Job, targetLanguage: 'ar' | 'en') {
  if (targetLanguage === 'ar' && job.titleAr && job.descriptionAr) {
    return {
      title: job.titleAr,
      description: job.descriptionAr,
      responsibilities: job.responsibilitiesAr ?? [],
      requirements: job.requirementsAr ?? [],
    };
  }

  const { data, error } = await supabase.functions.invoke('career-concierge', {
    body: {
      mode: 'translate',
      language: targetLanguage,
      job: {
        title: job.title,
        description: job.description,
        responsibilities: job.responsibilities,
        requirements: job.requirements,
      },
    },
  });
  if (error) throw error;
  if (!data || typeof data.title !== 'string' || typeof data.description !== 'string') {
    throw new Error('Translation is temporarily unavailable.');
  }
  return data as {
    title: string;
    description: string;
    responsibilities: string[];
    requirements: string[];
  };
}

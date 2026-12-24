import { specializationBySlug } from '@/data/platform';
import type { Job } from '@/types';

/** Arabic and English search share the same normalization on all platforms. */
export function normalizeSearch(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase().trim();
}

export function jobMatchesQuery(job: Job, query: string) {
  const tokens = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const discipline = specializationBySlug(job.specializationSlug);
  const text = normalizeSearch([discipline?.name, discipline?.nameAr, discipline?.fieldName, discipline?.fieldNameAr, ...(discipline?.aliases ?? []), job.title, job.titleAr, job.company, job.location, job.locationSlug,
    job.description, job.descriptionAr, job.workMode, job.type, ...job.skills].filter(Boolean).join(' '));
  return tokens.every((token) => text.includes(token));
}

export function mergeById<T extends { id: string }>(existing: T[], incoming: T[]) {
  const records = new Map(existing.map((item) => [item.id, item]));
  incoming.forEach((item) => records.set(item.id, { ...records.get(item.id), ...item }));
  return [...records.values()];
}

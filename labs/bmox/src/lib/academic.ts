import { ALL_SPECIALIZATIONS, specializationBySlug } from '@/data/platform';
import { normalizeSearch } from '@/lib/search';

/** Exact track/field filters are separate from keyword search. Empty means all. */
export function matchesDiscipline(slug: string | null | undefined, field: string, specialization = '') {
  if (specialization) return slug === specialization;
  return !field || specializationBySlug(slug)?.fieldSlug === field;
}

export function findSpecializations(query: string, field = '') {
  const tokens = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return ALL_SPECIALIZATIONS.filter((item) => {
    if (field && item.fieldSlug !== field) return false;
    const text = normalizeSearch(`${item.name} ${item.nameAr} ${item.fieldName} ${item.fieldNameAr} ${item.aliases.join(" ")}`);
    return tokens.every((token) => text.includes(token));
  });
}

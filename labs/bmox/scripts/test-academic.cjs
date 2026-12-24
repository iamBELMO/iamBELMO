const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const localRequire = (name) => {
    if (name === '@/constants/theme') return {};
    if (!name.startsWith('@/')) throw new Error(`Unexpected test dependency ${name}`);
    return load(`src/${name.slice(2)}.ts`);
  };
  vm.runInNewContext(code, { exports, require: localRequire }, { filename: file });
  return exports;
}
const { CAREER_FIELDS, ALL_SPECIALIZATIONS, specializationBySlug } = load('src/data/platform.ts');
const { SKILL_OPTIONS } = load('src/data/skills.ts');
const { findSpecializations, matchesDiscipline } = load('src/lib/academic.ts');
const { jobMatchesQuery } = load('src/lib/search.ts');
const { translateInterfaceText: translate } = load('src/i18n/translations.ts');
assert.equal(new Set(ALL_SPECIALIZATIONS.map((s) => s.slug)).size, ALL_SPECIALIZATIONS.length);
assert.equal(new Set(SKILL_OPTIONS.map((s) => s.slug)).size, SKILL_OPTIONS.length);
for (const field of CAREER_FIELDS) {
  assert.ok(specializationBySlug(`${field.slug}-other`), `An unlisted degree must have a fallback in ${field.slug}`);
}
for (const [term, slug] of [
  ['تَمْرِيض', 'nursing'], ['محاسبة', 'accounting'], ['دكتور صيدلة', 'doctor-of-pharmacy'],
  ['معلم صف', 'class-teacher'], ['قانون', 'law'], ['فرنسية', 'french-language'],
  ['زراعة', 'plant-production'], ['سياحة', 'tourism-management'], ['chemistry', 'chemistry'],
]) {
  assert.ok(findSpecializations(term).some((item) => item.slug === slug), `Missing bilingual result ${term}`);
}
assert.equal(findSpecializations('تمريض', 'engineering').length, 0);
assert.equal(matchesDiscipline(undefined, ''), true, 'All fields must include uncategorized existing profiles/jobs');
assert.equal(matchesDiscipline('nursing', 'healthcare'), true);
assert.equal(matchesDiscipline('accounting', 'healthcare'), false);
assert.equal(matchesDiscipline('doctor-of-pharmacy', '', 'doctor-of-pharmacy'), true);
assert.equal(matchesDiscipline('pharmacy', '', 'doctor-of-pharmacy'), false, 'Do not silently equate different degree names');
const nursingRole = { title: 'Graduate placement', company: 'Clinic', location: 'Irbid', description: '', skills: [], specializationSlug: 'nursing' };
assert.equal(jobMatchesQuery(nursingRole, 'تمريض'), true, 'Arabic specialization should find an English role');
assert.equal(jobMatchesQuery(nursingRole, 'Nursing Irbid'), true);
assert.equal(jobMatchesQuery(nursingRole, 'محاسبة'), false);
for (const skill of SKILL_OPTIONS) {
  assert.ok(skill.nameAr.trim());
  assert.equal(translate(skill.name, 'ar'), skill.nameAr);
}
const seedSql = fs.readdirSync('supabase/migrations').filter((n) => n.endsWith('.sql')).map((n) => fs.readFileSync(`supabase/migrations/${n}`, 'utf8')).join('\n');
for (const track of ALL_SPECIALIZATIONS) assert.ok(seedSql.includes(`'${track.slug}'`), `Track ${track.slug} must exist in DB seeds`);
for (const skill of SKILL_OPTIONS) assert.ok(seedSql.includes(`'${skill.slug}'`), `Skill ${skill.slug} must exist in DB seeds`);
const expansion = fs.readFileSync('supabase/migrations/202609170001_all_disciplines.sql', 'utf8');
assert.equal(/\b(drop|truncate|delete)\b/i.test(expansion), false);
assert.ok(expansion.includes('on conflict (slug) do update'));
console.log(`PASS academic: ${CAREER_FIELDS.length} fields, ${ALL_SPECIALIZATIONS.length} tracks, ${SKILL_OPTIONS.length} skills; Arabic/English search, cross-field filtering, missing-degree fallbacks, translations, DB seed coverage`);

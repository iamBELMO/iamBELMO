const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const cache = new Map();
const storage = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(
    code,
    {
      exports,
      URL,
      require: (name) =>
        name === "@/lib/supabase" ? {} : load(`src/${name.slice(2)}.ts`),
      globalThis: {
        localStorage: {
          getItem: (k) => storage.get(k),
          setItem: (k, v) => storage.set(k, v),
          removeItem: (k) => storage.delete(k),
        },
      },
    },
    { filename: file },
  );
  return exports;
}
const w = load("src/lib/workspace.ts");
w.writeDraft("user-a", "job-a", "Private draft");
assert.equal(w.readDraft("user-b", "job-a"), "");
assert.equal(w.readDraft("user-a", "job-b"), "");
assert.equal(w.readDraft("user-a", "job-a"), "Private draft");
w.writeDraft("user-a", "job-a", "");
assert.equal(w.readDraft("user-a", "job-a"), "");
const p = {
  name: "<img src=x onerror=alert(1)>",
  headline: "Nurse",
  bio: "A&B",
  education: "Nursing",
  skills: ["Care"],
  entries: [
    {
      title: "<script>bad</script>",
      organization: "Hospital",
      description: "Clinical placement",
    },
  ],
};
const html = w.resumeHtml(p, true);
assert.ok(html.includes('dir="rtl"'));
assert.ok(!html.includes("<script>"));
assert.ok(!html.includes("<img"));
assert.ok(html.includes("&lt;img"));
assert.equal(w.safeWebUrl("javascript:alert(1)"), null);
const r = w.explainMatch(
  {
    specializationSlug: "nursing",
    skills: ["Patient Care", "First Aid"],
    locationSlug: "irbid",
    workMode: "On-site",
  },
  { specialization_slugs: ["nursing"], location_slug: "irbid" },
  ["Patient Care"],
  false,
);
assert.ok(r.some((x) => x.includes("First Aid")));
assert.ok(r.some((x) => x.includes("selected city")));
assert.ok(!r.some((x) => x.includes("%")));
console.log(
  "PASS career: private draft isolation and clearing, safe bilingual resume HTML, unsafe URL rejection, explained discipline/location/skill comparisons.",
);

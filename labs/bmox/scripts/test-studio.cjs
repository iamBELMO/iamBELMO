const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const cache = new Map(),
  local = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      exports,
      require: (n) =>
        n === "@/lib/supabase" ? {} : load("src/lib/studio/content.ts"),
      globalThis: {
        localStorage: {
          getItem: (k) => local.get(k),
          setItem: (k, v) => local.set(k, v),
          removeItem: (k) => local.delete(k),
        },
      },
    },
  );
  return exports;
}
const c = load("src/lib/studio/content.ts"),
  s = load("src/lib/studio/storage.ts");
let doc = c.emptyDocument();
doc.solution = "Original solution";
doc.review = ["1"];
doc = c.switchMission(doc, "ledger");
assert.equal(doc.solution, "");
doc.solution = "Ledger answer";
doc = c.switchMission(doc, "brief");
assert.equal(doc.solution, "Original solution");
assert.equal(doc.review[0], "1");
assert.equal(
  c.parseDocument(JSON.parse(JSON.stringify(doc))).savedMissions.ledger
    .solution,
  "Ledger answer",
);
s.writeDraft("a", "general", doc, 3);
assert.equal(s.readDraft("a", "general").version, 3);
assert.equal(s.readDraft("b", "general"), null);
assert.equal(s.readDraft("a", "job"), null);
s.clearDraft("a", "general");
assert.equal(s.readDraft("a", "general"), null);
assert.equal(
  c.parseDocument({
    answers: { intro: 123, ask: "valid", __proto__: "bad" },
    mission: "unknown",
  }).mission,
  "brief",
);
assert.equal(
  c.parseDocument({ solution: "x".repeat(9000) }).solution.length,
  8000,
);
const job = {
  title: "Accountant",
  company: "Example",
  skills: ["Excel", "Excel", "Arabic", " arabic ", "ARABIC", " "],
  titleAr: "محاسب",
};
const plan = c.preparationPlan(job, [" excel "]);
assert.equal(plan.filter((x) => x.id.startsWith("skill:")).length, 1);
assert.equal(plan.find((x) => x.id.startsWith("skill:")).id, "skill:arabic");
assert.match(c.interviewQuestions(job)[0].text[1], /محاسب/);
assert.equal(new Set(c.MISSIONS.map((x) => x.id)).size, c.MISSIONS.length);
console.log(
  "PASS studio: mission switching preserves work, malformed data limits, private device drafts, deterministic skill gaps and bilingual interview context.",
);

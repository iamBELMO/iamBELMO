const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(path, requireMock = loadCatalogueModule, extras = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, require: requireMock, AbortController, Request, Response, TypeError, Error, setTimeout, clearTimeout, ...extras }, { filename: path });
  return exports;
}
function loadCatalogueModule(name) {
  const sources = {
    '@/data/platform': 'src/data/platform.ts',
    '@/data/skills': 'src/data/skills.ts',
    '@/i18n/academic': 'src/i18n/academic.ts',
  };
  return sources[name] ? load(sources[name]) : {};
}
async function main() {
  const { createReliableFetch, failureKind } = load('src/lib/network.ts');
  let calls = 0;
  const read = createReliableFetch(async () => { if (++calls === 1) throw new TypeError('Failed to fetch'); return new Response('ok'); }, { retryDelayMs: 0 });
  assert.equal(await (await read('https://example.test/read')).text(), 'ok'); assert.equal(calls, 2);
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    let writes = 0;
    const write = createReliableFetch(async () => { writes++; throw new TypeError('Failed to fetch'); }, { retryDelayMs: 0 });
    await assert.rejects(write('https://example.test/mutate', { method }));
    assert.equal(writes, 1, `${method} must not be replayed after a lost response`);
  }
  let denied = 0;
  const unauthorized = createReliableFetch(async () => { denied++; return new Response('', { status: 401 }); });
  assert.equal((await unauthorized('https://example.test/read')).status, 401); assert.equal(denied, 1);
  const hang = createReliableFetch((_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')))), { timeoutMs: 5, retryDelayMs: 0 });
  await assert.rejects(hang('https://example.test/message', { method: 'POST' }), { name: 'TimeoutError' });
  const controller = new AbortController(); let abortedCalls = 0;
  const cancelled = createReliableFetch((_url, options) => { abortedCalls++; return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')))); }, { retryDelayMs: 0 });
  const pending = cancelled('https://example.test/read', { signal: controller.signal }); controller.abort(); await assert.rejects(pending); assert.equal(abortedCalls, 1);
  assert.equal(failureKind({ code: 'PGRST202', message: 'missing function in schema cache' }), 'setup');
  assert.equal(failureKind({ code: '42501', message: 'new row violates row-level security policy' }), 'permission');
  assert.equal(failureKind({ status: 401, message: 'JWT expired' }), 'session');
  assert.equal(failureKind(new TypeError('Failed to fetch')), 'offline');
  console.log('PASS transport: GET recovery, no mutation replay, auth failure, timeout, cancellation, classified errors');

  const { jobMatchesQuery } = load('src/lib/search.ts');
  const job = { title: 'مهندس برمجيات', company: 'Acme', location: 'إِرْبِد، الأردن', skills: ['React Native'], description: 'Hybrid team', workMode: 'Hybrid', type: 'Full-time' };
  assert.equal(jobMatchesQuery(job, 'اربد'), true);
  assert.equal(jobMatchesQuery(job, 'Acme react'), true);
  assert.equal(jobMatchesQuery(job, 'عمان'), false);
  assert.equal(jobMatchesQuery(job, 'React missing'), false);
  console.log('PASS search: Arabic diacritics, hamza, city, multiple terms, no false matches');

  const { mergeMessages } = load('src/lib/messageState.ts');
  const first = { id: 'a', created_at: '2026-09-16T10:00:00Z', body: 'hello', message_attachments: [{ id: 'file' }] };
  const latest = { id: 'b', created_at: '2026-09-16T10:01:00Z', body: 'reply' };
  const reconciled = mergeMessages([latest, first], [{ id: 'a', created_at: first.created_at, body: 'edited' }]);
  assert.equal(reconciled.length, 2); assert.equal(reconciled[0].body, 'edited'); assert.equal(reconciled[0].message_attachments[0].id, 'file'); assert.equal(reconciled[1].id, 'b');
  console.log('PASS messages: realtime + fetch reconciliation preserves new arrivals and attachments');

  let stored = null; let inserts = 0;
  const client = { from() { let row; let reading = false; return {
    insert(value) { row = value; inserts++; return this; }, select() { return this; }, eq() { reading = true; return this; },
    single() {
      if (reading) return Promise.resolve({ data: stored, error: null });
      if (stored) return Promise.resolve({ data: null, error: { code: '23505', message: 'duplicate' } });
      stored = { ...row, created_at: first.created_at }; return Promise.resolve({ data: null, error: { message: 'Failed to fetch' } });
    },
  }; } };
  const { sendMessage, validateMessageAttachment } = load('src/lib/messaging.ts', () => ({ supabase: client }));
  await assert.rejects(sendMessage('conversation', 'sender', 'Hello', 'stable-message-id'));
  const delivered = await sendMessage('conversation', 'sender', 'Hello', 'stable-message-id');
  assert.equal(delivered.id, 'stable-message-id'); assert.equal(inserts, 2);
  await assert.rejects(sendMessage('conversation', 'sender', 'Different content', 'stable-message-id'));
  assert.throws(() => validateMessageAttachment({ size: 24, mimeType: 'application/x-executable' }));
  assert.throws(() => validateMessageAttachment({ size: 16 * 1024 * 1024, mimeType: 'image/jpeg' }));
  assert.equal(validateMessageAttachment({ size: 24, mimeType: 'application/pdf' }).size, 24);
  console.log('PASS delivery: committed-but-lost response can be retried without a second message; changed content is rejected');

  let pages = 0;
  const catalogueClient = { from() { return { select() { return this; }, eq() { return this; }, order() { return this; }, range(offset, end) { pages++; const size = offset === 0 ? end - offset + 1 : 3; return Promise.resolve({ data: Array.from({ length: size }, (_, n) => ({ id: String(offset + n), title: 'Role', description: '', companies: { name: 'Company' }, job_skills: [], work_mode: 'remote', employment_type: 'full_time', salary_min: null, salary_max: null, currency: 'JOD' })), error: null }); } }; } };
  const { loadDatabaseJobs } = load('src/lib/careerPlatform.ts', (name) => name.includes('supabase') ? { supabase: catalogueClient } : {});
  const catalogue = await loadDatabaseJobs(); assert.equal(catalogue.length, 203); assert.equal(pages, 2);
  console.log('PASS catalogue: search reads beyond the first 100 roles');

  let talentPages = 0;
  const talentClient = {
    rpc() { return { order() { return this; }, range(start, end) {
      talentPages++;
      const count = Math.max(0, Math.min(end + 1, 107) - start);
      return Promise.resolve({ data: Array.from({ length: count }, (_, n) => ({ id: String(start + n), full_name: `Person ${start + n}`, city: 'Amman', proof_score: 0 })), error: null });
    } }; },
    from() { return { select() { return this; }, in() { return Promise.resolve({ data: [], error: null }); } }; },
  };
  const { listDiscoverableTalent } = load('src/lib/companyPlatform.ts', (name) => name.includes('supabase') ? { supabase: talentClient } : {});
  const talent = await listDiscoverableTalent();
  assert.equal(talent.length, 107); assert.equal(talentPages, 3);
  console.log('PASS network directory: search includes profiles after the first 100');

  const { translateInterfaceText } = load('src/i18n/translations.ts');
  assert.equal(translateInterfaceText('Your work.', 'ar'), 'شغلك.');
  assert.equal(translateInterfaceText('Check connection', 'ar'), 'افحص الاتصال');
  assert.equal(translateInterfaceText('Write a message', 'en'), 'Write a message');

}
main().catch((error) => { console.error(error); process.exitCode = 1; });

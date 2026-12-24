/* Read-only diagnostics. No passwords, private messages, tokens, or user rows are printed. */
const fs = require('node:fs');
if (fs.existsSync('.env.local')) {
  if (typeof process.loadEnvFile !== 'function') {
    console.error('Use Node 20.12+ (your Node 24 works) to load .env.local safely.');
    process.exit(1);
  }
  process.loadEnvFile('.env.local');
}
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error('CONFIG: Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
  process.exit(1);
}
let origin;
try {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('invalid');
  origin = parsed.origin;
} catch {
  console.error('CONFIG: Supabase URL must be a valid HTTPS origin.');
  process.exit(1);
}
const setupCodes = new Set(['PGRST202', 'PGRST204', 'PGRST205', '42P01', '42883', '42703']);
async function probe(label, path, protectedResource = false) {
  try {
    const response = await fetch(`${origin}${path}`, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    let payload = null;
    try { payload = await response.json(); } catch {}
    const code = typeof payload?.code === 'string' ? payload.code : '';
    if (response.ok) { console.log(`PASS ${label}: HTTP ${response.status}`); return true; }
    if (setupCodes.has(code)) { console.error(`SETUP ${label}: ${code}. Review pending migrations with npx supabase db push --dry-run.`); return false; }
    if (protectedResource && [401, 403].includes(response.status)) { console.log(`PROTECTED ${label}: HTTP ${response.status}. Test signed-in access using Settings > Connection check.`); return true; }
    const hint = response.status === 401 ? 'Check that the public key belongs to this project.' : response.status === 429 ? 'Rate limited. Wait before trying again.' : response.status >= 500 ? 'Service unavailable. Check project status in Supabase.' : 'Review this status in the Supabase dashboard.';
    console.error(`FAIL ${label}: HTTP ${response.status}${code ? ` / ${code}` : ''}. ${hint}`);
    return false;
  } catch (error) {
    console.error(`NETWORK ${label}: ${error.name === 'TimeoutError' ? 'Timeout' : 'Connection failed'}. Check internet, DNS, and the project status in Supabase.`);
    return false;
  }
}
async function main() {
  console.log('BMOX service check — read only; no keys or user content in output.');
  if (!await probe('Authentication endpoint', '/auth/v1/settings')) { process.exitCode = 1; return; }
  const results = await Promise.all([
    probe('Published opportunities', '/rest/v1/jobs?select=id&status=eq.active&limit=0', true),
    probe('Conversation schema', '/rest/v1/messages?select=id&limit=0', true),
    probe('Attachment schema', '/rest/v1/message_attachments?select=id&limit=0', true),
    probe('Saved search schema', '/rest/v1/saved_searches?select=id&limit=0', true),
  ]);
  console.log('This check does not prove that sending messages works. Complete the signed-in, two-account test in docs/BMOX_11_RELEASE.md.');
  if (results.some((ok) => !ok)) process.exitCode = 1;
}
main().catch(() => { console.error('Diagnostic did not finish.'); process.exitCode = 1; });

const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, modules) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { exports, require: name => modules[name] ?? {} }, { filename: file });
  return exports;
}
const settle = () => new Promise(resolve => setImmediate(resolve));
async function main() {
  let reply = { data: null, error: null };
  const calls = [];
  const api = load('src/lib/platformAdmin.ts', {
    '@/lib/supabase': { supabase: { rpc: (name, args) => { calls.push({ name, args }); return Promise.resolve(reply); } } },
  });
  for (const value of [null, true, 'admin', 'service_role', { role: 'platform_owner' }]) {
    reply = { data: value, error: null }; assert.equal(await api.getPlatformRole(), null);
  }
  reply = { data: 'platform_owner', error: null }; assert.equal(await api.getPlatformRole(), 'platform_owner');
  reply = { data: 'platform_admin', error: null }; assert.equal(await api.getPlatformRole(), 'platform_admin');
  reply = { data: null, error: { code: 'PGRST202' } }; await assert.rejects(() => api.getPlatformRole());
  const target = { id: 'target-uid', staff_role: null };
  reply = { data: null, error: null };
  const count = calls.length;
  await assert.rejects(() => api.performAdminAction({ kind: 'staff', user: target, grant: true }, ' x '));
  assert.equal(calls.length, count, 'invalid reasons are rejected before a request');
  await api.performAdminAction({ kind: 'staff', user: target, grant: true }, '  Trusted helper  ');
  assert.equal(calls.at(-1).name, 'platform_set_staff');
  assert.equal(calls.at(-1).args.p_user_id, 'target-uid'); assert.equal(calls.at(-1).args.p_expected_role, 'none');
  assert.equal(calls.at(-1).args.p_reason, 'Trusted helper');
  await api.performAdminAction({ kind: 'job', job: { id: 'job-uid', status: 'active', admin_hidden: false }, hidden: true }, 'Vacancy review');
  assert.equal(calls.at(-1).args.p_expected_hidden, false); assert.equal(calls.at(-1).args.p_expected_status, 'active');
  reply = { data: null, error: { code: 'PT409', message: 'changed' } };
  const beforeFailure = calls.length;
  await assert.rejects(() => api.performAdminAction({ kind: 'staff', user: target, grant: true }, 'Trusted helper'));
  assert.equal(calls.length, beforeFailure + 1, 'no automatic mutation replay');
  assert.match(api.adminError(reply.error, false), /changed/i);
  assert.match(api.adminError({ code: 'PGRST202' }, false), /migration/i);

  // Exercise account switching, refresh and late request completion in the actual hook.
  let user = { id: 'owner-uid', email: 'owner@example.invalid', user_metadata: { is_admin: true } };
  const slots = []; let cursor = 0, focus, cleanup;
  const pending = [];
  const hooks = load('src/hooks/usePlatformRole.ts', {
    'react': {
      useState: initial => { const i = cursor++; if (!(i in slots)) slots[i] = initial;
        return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }]; },
      useCallback: fn => fn,
    },
    'expo-router': { useFocusEffect: fn => { focus = fn; } },
    '@/providers/AuthProvider': { useAuth: () => ({ user }) },
    '@/lib/platformAdmin': { getPlatformRole: () => new Promise((resolve, reject) => pending.push({ resolve, reject })) },
  });
  const render = () => { cursor = 0; return hooks.usePlatformRole(); };
  const focusNow = () => { cleanup?.(); cleanup = focus(); };
  assert.equal(render().role, null); focusNow();
  assert.equal(render().loading, true);
  // Editable owner-email/metadata flags never replace the server reply.
  pending.at(-1).resolve(null); await settle(); assert.equal(render().role, null);
  render().refresh(); assert.equal(render().role, null); assert.equal(render().loading, true); focusNow();
  pending.at(-1).resolve('platform_owner'); await settle(); assert.equal(render().role, 'platform_owner');
  render().refresh(); assert.equal(render().role, null, 'refresh clears prior grants synchronously'); focusNow();
  const old = pending.at(-1);
  user = { id: 'ordinary-uid', email: 'ordinary@example.test', user_metadata: { role: 'platform_owner' } };
  assert.equal(render().role, null, 'account change cannot reuse owner access'); focusNow();
  old.resolve('platform_owner'); await settle(); assert.equal(render().role, null, 'late owner response cannot reach another account');
  pending.at(-1).resolve(null); await settle(); assert.equal(render().loading, false);
  render().refresh(); render(); focusNow(); const afterUnmount = pending.at(-1); cleanup();
  const snapshot = JSON.stringify(slots); afterUnmount.resolve('platform_admin'); await settle(); assert.equal(JSON.stringify(slots), snapshot);
  user = null; assert.equal(render().role, null); assert.equal(render().loading, false);

  // Rendering the entry and access screen never trusts an email, client metadata or URL.
  const jsx = (type, props, key) => ({ type, props, key });
  let access = { role: null, loading: false, error: null, refresh() {} };
  const pushed = [];
  const modules = {
    '@/design/useDesignTheme': { useDesignTheme: () => ({ colors: {} }), createThemedStyles: factory => () => factory({}) },
    'react/jsx-runtime': { jsx, jsxs: jsx }, 'react': {},
    'react-native': { StyleSheet: { create: value => value } },
    '@/constants/theme': { Colors: {}, Radius: {} },
    '@/providers/PreferencesProvider': { usePreferences: () => ({ language: 'en' }) },
    '@/providers/AuthProvider': { useAuth: () => ({ user: { id: 'ordinary-uid', email: 'owner@example.invalid' } }) },
    '@/hooks/usePlatformRole': { usePlatformRole: () => access },
    'expo-router': { useRouter: () => ({ push: path => pushed.push(path) }) },
    '@/components/PlatformUi': { NavigationRow: 'NavigationRow' },
    '@/components/Experience': { Notice: 'Notice' },
    '@/lib/platformAdmin': api, '@/lib/production': { errorMessage: () => 'network unavailable' },
  };
  const entry = load('src/components/AdminEntry.tsx', modules).AdminEntry;
  assert.equal(entry(), null);
  access.role = 'platform_owner'; const link = entry(); link.props.onPress(); assert.equal(pushed[0], '/admin');
  const screen = load('src/app/admin.tsx', modules).default;
  const isConsole = value => value.type?.name === 'AdminConsole';
  assert.equal(isConsole(screen()), true);
  access = { ...access, role: null }; assert.equal(isConsole(screen()), false);
  access = { ...access, role: 'platform_owner', loading: true }; assert.equal(isConsole(screen()), false);
  access = { ...access, loading: false, error: { code: 'PGRST202' } }; assert.equal(isConsole(screen()), false);
  console.log('PASS admin access: server-only roles, no mutation replay, stale-state payloads, refresh/account-change isolation, cancelled requests, hidden menu and protected loading/error screens.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

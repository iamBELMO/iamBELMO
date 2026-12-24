const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, modules, extra = '') {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8') + extra, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { exports, require: name => modules[name] ?? {} }, { filename: file });
  return exports;
}
const jsx = (type, props, key) => ({ type, props, key });
let auth = { session: null, profile: null };
const screen = 'Screen', protectedGroup = 'Protected', stack = Object.assign(() => {}, { Screen: screen, Protected: protectedGroup });
const base = {
  '@/design/useDesignTheme': { useDesignTheme: () => ({ colors: {}, dark: false, isRtl: false }), createThemedStyles: factory => () => factory({}) },
  '@/design/Motion': { useQuietMotion: () => true },
  'react/jsx-runtime': { jsx, jsxs: jsx },
  'react': { useState: value => [value, () => {}] },
  'react-native': { StyleSheet: { create: x => x }, View: 'View' },
  '@/constants/theme': { Colors: {} },
  'expo-router': { Stack: stack },
  '@/providers/AuthProvider': { useAuth: () => auth },
};
const layout = load('src/app/_layout.tsx', base, '\nexport { AppNavigator as TestNavigator };');
function navigator() { return layout.TestNavigator().props.children.find(child => child.type === stack); }
function routes(node) {
  return [node].flat(Infinity).flatMap(child => {
    if (!child || typeof child !== 'object') return [];
    if (child.type === screen) return [child.props.name];
    if (child.type === protectedGroup && !child.props.guard) return [];
    return routes(child.props?.children);
  });
}

async function main() {
  // Use the installed navigation router, not a hand-written redirect approximation.
  const { StackRouter } = await import('@react-navigation/routers');
  const publicStack = navigator();
  const publicNames = routes(publicStack);
  assert.equal(publicStack.props.initialRouteName, 'index');
  assert.equal(publicNames[0], 'index');
  assert.ok(publicNames.includes('portfolio'), 'public sharing must remain available');
  auth = { session: { user: { id: 'test' } }, profile: { account_type: 'company' } };
  const signedInNames = routes(navigator());
  const router = StackRouter({ initialRouteName: publicStack.props.initialRouteName });
  const args = names => ({ routeNames: names, routeParamList: {}, routeGetIdList: {}, routeKeyChanges: [] });
  const initial = router.getInitialState(args(signedInNames));
  for (const name of ['settings', '(tabs)', 'employer', 'admin']) {
    const privateState = { ...initial, index: 0, routes: [{ key: `private-${name}`, name }] };
    const loggedOut = router.getStateForRouteNamesChange(privateState, args(publicNames));
    assert.equal(loggedOut.routes[loggedOut.index].name, 'index', `${name} logout fallback`);
    assert.ok(loggedOut.routes.every(route => publicNames.includes(route.name)));
  }
  const shared = { ...initial, index: 0, routes: [{ key: 'shared', name: 'portfolio', params: { id: 'share' } }] };
  assert.equal(router.getStateForRouteNamesChange(shared, args(publicNames)).routes[0].name, 'portfolio');

  const helper = load('src/lib/portfolioLink.ts', {});
  const valid = '3518b266-f5fb-47f0-a375-4454008977c5';
  for (const input of [undefined, null, '', 'bad', 'undefined', [valid], [valid, valid], 123, valid + ' ']) {
    assert.equal(helper.portfolioShareId(input), null);
  }
  assert.equal(helper.portfolioShareId(valid), valid);
  assert.equal(helper.portfolioShareId(valid.toUpperCase()), valid.toUpperCase());
  let id, requests = [], writes = [], effects = [], response;
  const modules = {
    ...base,
    'react': { useState: value => [value, next => writes.push(next)], useEffect: fn => effects.push(fn) },
    'expo-router': { Redirect: 'Redirect', useLocalSearchParams: () => ({ id }), useRouter: () => ({ replace() {} }) },
    '@/components/CareerUi': { CareerPage: 'Page', CareerCard: 'Card' },
    '@/components/Experience': { Notice: 'Notice' },
    '@/components/Buttons': { AppButton: 'Button' },
    '@/components/Typography': { AppText: 'Text' },
    '@/lib/portfolioLink': helper,
    '@/lib/production': { errorMessage: error => error.message },
    '@/lib/supabase': { supabase: { rpc: (name, params) => { requests.push({ name, params }); return response(); } } },
  };
  const page = load('src/app/portfolio.tsx', modules).default;
  for (id of [undefined, '']) {
    const result = page(); assert.equal(result.type, 'Redirect'); assert.equal(result.props.href, '/');
  }
  for (id of ['invalid', [valid, valid]]) assert.equal(page().type, 'Page');
  assert.equal(requests.length, 0); assert.equal(effects.length, 0);
  id = valid;
  const content = page(); assert.equal(content.key, valid);
  async function exercise(reply) {
    writes = []; effects = []; response = reply;
    content.type(content.props); const cleanup = effects[0]();
    await new Promise(resolve => setImmediate(resolve));
    return cleanup;
  }
  let cleanup = await exercise(() => Promise.resolve({ data: { snapshot: { name: 'Public test' } }, error: null }));
  assert.equal(requests.at(-1).name, 'read_public_portfolio');
  assert.equal(requests.at(-1).params.p_share_id, valid);
  assert.ok(writes.some(value => value?.name === 'Public test')); assert.equal(writes.at(-1), false); cleanup();
  cleanup = await exercise(() => Promise.reject(new Error('Network unavailable')));
  assert.ok(writes.includes('Network unavailable')); assert.equal(writes.at(-1), false); cleanup();
  cleanup = await exercise(() => Promise.resolve({ data: null, error: null }));
  assert.equal(writes.at(-1), false); assert.ok(!writes.some(value => typeof value === 'string')); cleanup();
  let resolvePending;
  cleanup = await exercise(() => new Promise(resolve => { resolvePending = resolve; }));
  cleanup(); const before = writes.length;
  resolvePending({ data: { snapshot: { name: 'Old response' } }, error: null });
  await new Promise(resolve => setImmediate(resolve)); assert.equal(writes.length, before);
  console.log('PASS auth routing: actual stack logout fallback, protected history removal, public sharing, missing/invalid ID without RPC, valid portfolio read, network failure, unpublished profile and unmount safety.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

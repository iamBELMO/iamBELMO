/* Exercise the actual intro component's lifecycle without a device or real timers. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync('src/components/BrandIntro.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
}).outputText;

function mount({ reduced = false, reject = false, pending = false } = {}) {
  let cursor = 0, dirty = false, tree, now = 0, nextTimer = 0, calls = 0, disposed = false;
  const slots = [], effects = [], timers = new Map(), animations = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!slots[i]) slots[i] = { value: initial };
      return [slots[i].value, (value) => { slots[i].value = value; dirty = true; }];
    },
    useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
    useCallback(fn, deps) {
      const i = cursor++;
      if (!slots[i] || !same(slots[i].deps, deps)) slots[i] = { value: fn, deps };
      return slots[i].value;
    },
    useEffect(fn, deps) {
      const i = cursor++;
      if (!slots[i] || !same(slots[i].deps, deps)) {
        const old = slots[i]; slots[i] = { deps };
        effects.push(() => { old?.cleanup?.(); slots[i].cleanup = fn(); });
      }
    },
  };
  const motion = () => {
    const instance = { start(cb) { this.callback = cb; }, stop() { this.callback?.({ finished: false }); } };
    animations.push(instance); return instance;
  };
  const rn = {
    AccessibilityInfo: {
      isReduceMotionEnabled: () => pending ? new Promise(() => {}) : reject ? Promise.reject(new Error('unavailable')) : Promise.resolve(reduced),
      addEventListener: () => ({ remove() {} }),
    },
    Animated: { Value: class { constructor(v) { this.value = v; } setValue(v) { this.value = v; } interpolate(v) { return v; } },
      View: 'AnimatedView', sequence: motion, timing: () => ({}), delay: () => ({}) },
    Easing: { out: x => x, inOut: x => x, cubic: 'cubic', quad: 'quad' },
    ActivityIndicator: 'ActivityIndicator', Image: 'Image', Platform: { OS: 'web' }, Pressable: 'Pressable', SafeAreaView: 'SafeAreaView', Text: 'Text', View: 'View',
    StyleSheet: { create: x => x, absoluteFillObject: {}, absoluteFill: {} },
    useWindowDimensions: () => ({ width: 390, height: 844 }),
  };
  const exports = {};
  const jsx = (type, props) => ({ type, props });
  vm.runInNewContext(source, { exports, require(name) {
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === 'react-native') return rn;
    if (name === '@/constants/brand') return { BMOX_LOGO: 1 };
    if (name === '@/providers/PreferencesProvider') return { usePreferences: () => ({ language: 'en' }) };
    if (name === 'expo-linear-gradient') return { LinearGradient: 'Gradient' };
    if (name === 'expo-status-bar') return { StatusBar: 'StatusBar' };
    throw new Error(name);
  }, setTimeout(fn, delay) { const id = ++nextTimer; timers.set(id, { fn, at: now + delay }); return id; },
  clearTimeout(id) { timers.delete(id); },
  });
  const onFinish = () => calls++;
  function render() { dirty = false; cursor = 0; tree = exports.BrandIntro({ onFinish }); while (effects.length) effects.shift()(); }
  function find(type, node = tree) {
    if (!node || typeof node !== 'object') return;
    if (node.type === type) return node;
    for (const child of [node.props?.children].flat(Infinity)) { const found = child == null ? undefined : find(type, child); if (found) return found; }
  }
  render();
  return {
    get calls() { return calls; }, get animations() { return animations; },
    load() { find('Image').props.onLoad(); }, fail() { find('Image').props.onError(); }, skip() { find('Pressable').props.onPress(); },
    async flush() { await Promise.resolve(); await Promise.resolve(); if (dirty && !disposed) render(); },
    advance(ms) { now += ms; for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.fn(); } },
    unmount() { disposed = true; slots.forEach(s => s?.cleanup?.()); },
  };
}

(async () => {
  const normal = mount(); normal.load(); await normal.flush();
  assert.equal(normal.animations.length, 1);
  normal.animations[0].callback({ finished: true }); normal.skip(); normal.advance(5000);
  assert.equal(normal.calls, 1, 'animation, skip and watchdog must finish only once'); normal.unmount();
  const reduced = mount({ reduced: true }); reduced.load(); await reduced.flush();
  assert.equal(reduced.animations.length, 0); reduced.advance(1200); assert.equal(reduced.calls, 1); reduced.unmount();
  const stalled = mount({ pending: true }); stalled.advance(10000); assert.equal(stalled.calls, 1); stalled.unmount();
  const slow = mount(); await slow.flush(); slow.advance(5000);
  assert.equal(slow.calls, 0, 'slow download must not consume the logo display period');
  slow.load(); await slow.flush(); slow.advance(2000);
  assert.equal(slow.calls, 0, 'old loading deadline must be cleared after load');
  slow.animations[0].callback({ finished: true }); assert.equal(slow.calls, 1); slow.unmount();
  const unknownMotion = mount({ pending: true }); unknownMotion.load(); await unknownMotion.flush();
  unknownMotion.advance(1000); await unknownMotion.flush(); unknownMotion.advance(1200);
  assert.equal(unknownMotion.calls, 1, 'stalled accessibility must fall back to a static logo'); unknownMotion.unmount();
  const missing = mount(); missing.fail(); missing.skip(); assert.equal(missing.calls, 1); missing.unmount();
  const rejected = mount({ reject: true }); rejected.load(); await rejected.flush();
  assert.equal(rejected.animations.length, 0); rejected.advance(1200); assert.equal(rejected.calls, 1); rejected.unmount();
  const cancelled = mount(); cancelled.load(); await cancelled.flush(); cancelled.unmount();
  cancelled.animations[0].callback({ finished: true }); cancelled.advance(5000); assert.equal(cancelled.calls, 0);
  const early = mount(); early.unmount(); await early.flush(); early.advance(5000); assert.equal(early.calls, 0);
  console.log('PASS brand intro: slow first download, independent display deadline, normal completion, reduced motion, missing image, stalled accessibility, rejection fallback, finish-once and unmount cleanup.');
})().catch(error => { console.error(error); process.exitCode = 1; });

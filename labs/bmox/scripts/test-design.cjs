const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const rn = require('react-native-web');
let preferences = { themeMode: 'light', language: 'ar', isRtl: true, translate: s => s };
const modules = {
  '@/lib/installStorage': {},
  '@/providers/PreferencesProvider': { usePreferences: () => preferences },
  '@/design/Fonts': { useDesignFonts: () => true },
  './Fonts': { useDesignFonts: () => true },
  '@/design/Motion': { PressFeedback: rn.Pressable, Entrance: rn.View },
  './Motion': { PressFeedback: rn.Pressable },
  '@expo/vector-icons/Ionicons': { __esModule: true, default: () => null },
  'react-native': rn,
};
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(code, { exports, require(name) {
    if (modules[name]) return modules[name];
    if (name.startsWith('@/') || name.startsWith('./')) {
      const base = name.startsWith('@/') ? 'src/' + name.slice(2) : require('node:path').join(require('node:path').dirname(file), name);
      return load(['.ts', '.tsx'].map(ext => base + ext).find(path => fs.existsSync(path)));
    }
    return require(name);
  } }, { filename: file });
  return exports;
}
const theme = load('src/constants/theme.ts');
const luminance = hex => {
  const rgb = hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
};
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
let minimum = Infinity;
for (const colors of [theme.LightColors, theme.DarkColors]) {
  for (const surface of ['canvas', 'surface', 'surfaceMuted', 'surfaceElevated']) for (const text of ['text', 'textSecondary', 'textTertiary']) {
    const ratio = contrast(colors[text], colors[surface]); minimum = Math.min(minimum, ratio);
    assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}`);
  }
  for (const [foreground, background] of [['onPrimary','primary'],['onAccent','accent'],['success','successSoft'],['warning','warningSoft'],['danger','dangerSoft'],['accentText','primarySoft'],['secondary','secondarySoft']]) assert.ok(contrast(colors[foreground], colors[background]) >= 4.5, `${foreground} on ${background}`);
  assert.ok(contrast(colors.lineStrong, colors.surface) >= 3, 'input boundary');
  assert.ok(contrast(colors.focus, colors.surface) >= 3, 'focus ring');
}
assert.equal(theme.resolveColors('system', 'dark'), theme.DarkColors);
assert.equal(theme.resolveColors('light', 'dark'), theme.LightColors);
assert.ok(theme.Layout.minTouch >= 44);
const { AppButton } = load('src/components/Buttons.tsx');
const { Input } = load('src/design/Primitives.tsx');
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
for (const language of ['ar', 'en']) for (const themeMode of ['light', 'dark']) {
  preferences = { ...preferences, language, isRtl: language === 'ar', themeMode };
  const button = render(AppButton, { label: language === 'ar' ? 'حفظ التغييرات' : 'Save changes', loading: true, onPress() { throw new Error('disabled'); } });
  assert.match(button, /aria-disabled="true"/); assert.match(button, /aria-busy="true"/);
  const field = render(Input, { label: 'Email', value: 'member@example.test', onChangeText() {}, keyboardType: 'email-address', error: 'Check your email address.' });
  assert.match(field, /aria-label="Email"/); assert.match(field, /aria-live="polite"/); assert.match(field, /text-align:left/);
}
console.log(`PASS design: light/dark semantic text contrast (minimum ${minimum.toFixed(2)}:1), status contrast, focus/boundary contrast, loading-button accessibility, bilingual email direction, error announcements and theme resolution.`);

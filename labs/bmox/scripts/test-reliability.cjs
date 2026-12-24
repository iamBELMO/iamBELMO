const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, globals = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { exports, ...globals }, { filename: file });
  return exports;
}

async function main() {
  let focused = false;
  let current;
  function element(tag) {
    return {
      tag, style: {}, children: [], events: {},
      setAttribute() {},
      append(child) { this.children.push(child); },
      addEventListener(event, callback) { this.events[event] = callback; },
      querySelectorAll(tagName) { return this.children.filter((child) => child.tag === tagName); },
      focus() { this.focused = true; },
      showModal() { this.open = true; },
      close() { this.open = false; },
      remove() { this.removed = true; },
    };
  }
  const document = {
    activeElement: { focus() { focused = true; } },
    createElement: element,
    body: { append(dialog) { current = dialog; } },
  };
  const { Alert } = load('src/lib/alert.web.ts', { document });
  let deleted = 0;
  Alert.alert('Delete?', '<img src=x onerror=alert(1)>', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress() { deleted++; } },
  ]);
  assert.equal(deleted, 0);
  assert.equal(current.children[1].textContent, '<img src=x onerror=alert(1)>');
  assert.equal(current.querySelectorAll('button')[0].focused, true);
  const button = current.querySelectorAll('button')[1];
  button.events.click(); button.events.click();
  assert.equal(deleted, 1, 'Double click must not repeat a destructive action');
  assert.equal(current.removed, true);
  assert.equal(focused, true);
  Alert.alert('Cancel test', '', [{ text: 'Delete', onPress() { deleted++; } }]);
  current.events.cancel({ preventDefault() {} });
  assert.equal(deleted, 1, 'Escape must never approve a destructive action');
  Alert.alert('First', '', [{ text: 'More', onPress() { Alert.alert('Second'); } }]);
  current.querySelectorAll('button')[0].events.click();
  assert.equal(current.children[0].textContent, 'Second');
  assert.equal(current.open, true);
  load('src/lib/alert.web.ts').Alert.alert('SSR must be safe');

  const calls = [];
  const query = {
    select() { return this; }, eq() { return this; },
    order(key, options) { calls.push([key, options.ascending]); return this; },
    limit(size) { assert.equal(size, 300); return Promise.resolve({ data: [{ id: 'new' }, { id: 'old' }], error: null }); },
    upsert(row, options) { assert.equal(options.ignoreDuplicates, true); return Promise.resolve({ error: null }); },
  };
  const messaging = load('src/lib/messaging.ts', {
    require() { return { supabase: { from() { return query; } } }; },
  });
  const messages = await messaging.listMessages('conversation');
  assert.equal(messages[0].id, 'old');
  assert.equal(messages[1].id, 'new');
  assert.deepEqual(calls, [['created_at', false], ['id', false]]);
  await messaging.blockUser('me', 'other');
  console.log('PASS: dialog confirmation, cancellation, nested menus, text safety, SSR, latest message ordering, duplicate block handling');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

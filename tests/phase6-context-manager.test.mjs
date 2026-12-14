import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/context-manager.js';

const ctx = globalThis.EmploStartContext;

// Minimal localStorage shim for Node ESM test
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
}

test('Context manager adds details, file context, and questionnaire answers and deletes on command', () => {
  ctx.wipeAllContext();
  assert.equal(ctx.readContextList().length, 0);

  let list = ctx.addContextItem({ kind: 'details', label: 'Target Role', content: 'HR Operations Lead in Karachi' });
  assert.equal(list.length, 1);

  list = ctx.addContextItem({ kind: 'file', label: 'Profile.pdf', sourceFile: 'Profile.pdf', content: 'Top Skills: Payroll, ATS' });
  assert.equal(list.length, 2);

  list = ctx.addContextItem({ kind: 'questionnaire', label: '4-Step Check-In', content: 'Focus: LinkedIn SMO' });
  assert.equal(list.length, 3);
  assert.match(ctx.getCombinedContextText(), /HR Operations Lead/);

  const firstId = list[0].id;
  list = ctx.deleteContextItem(firstId);
  assert.equal(list.length, 2);
  assert.equal(ctx.getCombinedContextText().includes('HR Operations Lead'), false);

  ctx.wipeAllContext();
  assert.equal(ctx.readContextList().length, 0);
  assert.equal(ctx.getCombinedContextText(), '');
});

test('Context manager uses pure DOM creation without prohibited patterns', () => {
  const src = fs.readFileSync(path.resolve('js', 'context-manager.js'), 'utf8');
  assert.equal(/\binnerHTML\b/.test(src), false);
  assert.equal(/\bon(click|change|submit)\s*=/.test(src), false);
});

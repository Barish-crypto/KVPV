import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('context brain resets an invalid stored profile instead of staying corrupt', async () => {
  const actor = '10158939833447';
  const key = 'KVPV_CONTEXT_BRAIN_PROFILE_V1:' + encodeURIComponent(actor);
  const store = new Map([[key, '{bad json']]);
  const w = {
    __KVPV_OWN_ACTOR_ID: actor,
    _Ba: { _rJ: { _O$: { ins: { actorId: actor, isDead: false } } } },
    setInterval() { return null; },
    clearInterval() {},
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: k => store.delete(k)
    }
  };
  const saved = [
    ['window', Object.getOwnPropertyDescriptor(globalThis, 'window')],
    ['KVPV_V1', Object.getOwnPropertyDescriptor(globalThis, 'KVPV_V1')],
    ['KVPV_DAILY', Object.getOwnPropertyDescriptor(globalThis, 'KVPV_DAILY')]
  ];
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  globalThis.KVPV_V1 = { timers: { setInterval() { return null; }, clearInterval() {} } };
  globalThis.KVPV_DAILY = { tuVuotStart() {}, tuVuotIdle() { return false; }, status() { return {}; } };
  try {
    const mod = await import('../esm/modules/43-context-brain.mjs?profile-recovery');
    mod.initialize();
    const profile = w.KVPV_CONTEXT_BRAIN?.profile();
    assert.ok(profile, 'context brain API must be installed');
    assert.equal(profile.status, 'ready');
    assert.equal(profile.error, '');
    assert.equal(profile.recoveredFrom, 'stored profile invalid JSON');
    assert.equal(store.has(key), false, 'corrupt profile must be removed so persistence can resume');
  } finally {
    w.KVPV_CONTEXT_BRAIN?.stopAutoPve?.();
    for (const [name, descriptor] of saved.reverse()) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
});

test('adaptive combo profile self-heals instead of staying corrupt', () => {
  const source = read('esm/modules/12-basic-outside.mjs');
  assert.ok(source.includes("storageRecoveredFrom:''"), 'adaptive profile must track recovery reason');
  assert.match(source, /resetAdaptive\('stored profile failed validation'\)/);
  assert.match(source, /resetAdaptive\('stored profile invalid JSON'\)/);
  assert.match(source, /adaptive\.contexts\.clear\(\)/);
  assert.match(source, /recoveredFrom:adaptive\.storageRecoveredFrom/);
  assert.ok(!source.includes("adaptiveStorageError('corrupt','stored profile failed validation')"));
});

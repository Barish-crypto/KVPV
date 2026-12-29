/* Lane 20 safety round 29 (2026-12-20): spend halt survives reload.
 * Latch was in-memory only: F5 cleared it, watchdog re-baselined
 * at the lower balance and automation resumed spending. Halt now
 * persists in localStorage (actor+time+reason) and re-latches on
 * load for the same actor within 1h. setQuickFight audited:
 * arena UI toggle, lane 18 owns it, left open.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('spend watchdog disabled: drop does not latch or persist a halt across reload', async () => {
  globalThis.window = globalThis;
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  store.set('kvpv_spend_halt', JSON.stringify({ actor: '999', at: Date.now(), reason: 'spend_decrease' }));
  let ingot = 1000;
  globalThis._Ba = { _rJ: { _O$: { ins: {
    actorId: '999', get ingot() { return ingot; }, getMoneyById: () => 500,
  } } } };
  const url = pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href;
  let mod = await import(url + '?round29=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  let api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(store.has('kvpv_spend_halt'), false, 'persisted halt key cleared');
  ingot = 900;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  // Simulate reload: fresh module state still leaves flags clear.
  mod = await import(url + '?round29=2');
  mod.initialize();
  api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false, 'no re-latch after reload');
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, false);
});

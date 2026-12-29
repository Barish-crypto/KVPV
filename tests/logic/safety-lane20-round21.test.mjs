/* Lane 20 safety round 21 (2026-12-20): watchdog transient actor.
 * During relogin/scene change actorId reads empty while balances
 * read 0; checkSpendWatchdog compared 0 against the baseline and
 * latched a false spend halt. No actor = no verdict: skip until
 * the actor reads back. Match/fight entry senders left open --
 * lane 18 owns arena entry, blocking would break it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('spend watchdog disabled: empty actor or real drop never latches halt', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  let actor = '999', ingot = 1000;
  globalThis._Ba = { _rJ: { _O$: { ins: {
    get actorId() { return actor; },
    get ingot() { return ingot; },
    getMoneyById: () => 500,
  } } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round21=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  actor = ''; ingot = 0;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  actor = '999'; ingot = 1000;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  ingot = 900;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false, 'real drop does not halt while disabled');
});

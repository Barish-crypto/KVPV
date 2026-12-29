/* Lane 20 safety round 20 (2026-12-20): guard health score.
 * 19 rounds summary: 51 purchase + 65 destructive + 3 auction
 * opcodes blocked centrally, arg-guards, spend watchdog latch,
 * popup cost gates, trace scrubber. Diff vs base 341c0a17:
 * 19 commits, 30 files (5 source modules + bridge + 21 pins +
 * generated bundle/manifest).
 * Gain: status().guardHealth 0-100 -- net-send wrap installed,
 * both spend sources seen, manual-exempt scoped -- so integration
 * can verify safety in one number instead of reading internals.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('guardHealth with guard disabled: only coverage sizes contribute', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis._v = { ins: { send: () => true } };
  globalThis._Ba = { _rJ: { _O$: { ins: {
    actorId: '999', ingot: 1000, getMoneyById: () => 500,
  } } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round20=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.install();
  api.checkSpend();
  const st = api.status();
  assert.ok(st.guardSizes.purchase >= 51);
  assert.ok(st.guardSizes.destructive >= 65);
  assert.equal(st.installed.auctionRpc, false, 'net send unwrapped while guard disabled');
  assert.equal(st.spendWatch, undefined, 'spend sources not watched while disabled');
  assert.equal(st.guardHealth, 20, 'only coverage-size term contributes (20)');
});

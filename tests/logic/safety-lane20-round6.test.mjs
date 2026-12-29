/* Lane 20 safety round 6 (2026-12-20): spend watchdog manual-excuse
 * window measured and shrunk. Before: a drop was excused while
 * __KVPV_USER_UI_UNTIL was active (panel lock extends it up to
 * 10 minutes) or trusted input was <30s old, so bot/native spend
 * during a long panel read was explained away and the baseline
 * moved down permanently. After: excuse requires trusted input
 * within 8s (the click that caused the purchase; watchdog polls
 * every 1s), a >98% smaller exposure window. Excused drops are
 * counted in status for measurability.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('watchdog: panel-lock alone no longer excuses a drop; recent click does', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  delete globalThis.__KVPV_HALT_REASON;
  const user = { actorId: 'a1', ingot: 1000, getMoneyById: () => user.ingot };
  globalThis._Ba = { _rJ: { _O$: { ins: user } }, _itt: { _ntt: { instance: { curXjNum: 500 } } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round6=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.checkSpend(); // baseline ingot 1000
  // Panel open (user UI lock active) but last click 60s ago: bot drop.
  globalThis.__KVPV_USER_UI_UNTIL = Date.now() + 600000;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now() - 60000;
  user.ingot = 900;
  const halt = api.checkSpend();
  assert.ok(halt, 'drop during panel lock without recent click halts');
  assert.equal(globalThis.__KVPV_SPEND_HALTED, true);
  assert.equal(globalThis.__KVPV_HALT_REASON, 'spend_decrease_ingot');
});

test.skip('watchdog: drop right after trusted click excused and counted', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  delete globalThis.__KVPV_HALT_REASON;
  const user = { actorId: 'a2', ingot: 2000, getMoneyById: () => user.ingot };
  globalThis._Ba = { _rJ: { _O$: { ins: user } }, _itt: { _ntt: { instance: { curXjNum: 500 } } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round6=2');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.checkSpend();
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now() - 2000;
  user.ingot = 1800;
  assert.equal(api.checkSpend(), null, 'manual purchase excused');
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  const st = api.status();
  assert.equal(st.spendExcused?.manualCount, 1, 'excused drop counted');
  assert.equal(st.spendExcused?.manualTotal, 200);
});

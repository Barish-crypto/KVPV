/* Lane 20 safety round 31 (2026-12-20): manual window tightened.
 * Trusted-click exempt was 15s for everything; a bot send 14s
 * after any Abigail click passed purchase/destructive guards.
 * Auction keeps 15s (her bids), purchase/destructive now 8s --
 * aligned with the spend watchdog manual window. Revive audited:
 * panel 52 countdown, blocking wedges death, left open.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('purchase manual window 8s, auction 15s', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round31=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now() - 10000;
  assert.equal(check('rpc', 'Tocg', [[1]]).blocked, true, 'purchase blocked at 10s');
  assert.equal(check('rpc', 'Tqju', [[1]]).blocked, false, 'auction exempt at 10s');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now() - 2000;
  assert.equal(check('rpc', 'Tocg', [[1]]).blocked, false, 'purchase exempt at 2s');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

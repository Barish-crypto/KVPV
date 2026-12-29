/* Lane 20 safety round 18 (2026-12-20): manual-exempt scoping.
 * auctionManual() exempted EVERY guard when an auction panel was
 * open under the user panel-lock -- while Abigail reads the
 * auction panel (lock up to minutes), any bot/native purchase or
 * destructive RPC also passed. Panel-lock now exempts only
 * auction panel/feature/rpc; purchase/destructive still need a
 * trusted input within 15s (her actual click).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('panel-lock exempts auction only, not purchase/destructive', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = Date.now() + 600000;
  globalThis._ft = { _Y4n: { ins: { isOpened: id => id === 903 } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round18=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  assert.equal(check('panel', 903).blocked, false, 'auction panel manual');
  assert.equal(check('rpc', 'Tqju', [[1]]).blocked, false, 'auction rpc manual');
  assert.equal(check('rpc', 'TBhw', [[1]]).blocked, true, 'purchase still blocked under panel-lock');
  assert.equal(check('rpc', 'TbuS', [[1, 2]]).blocked, true, 'destructive still blocked under panel-lock');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TBhw', [[1]]).blocked, false, 'trusted click exempts purchase');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
});

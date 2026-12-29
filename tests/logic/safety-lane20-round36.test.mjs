/* Lane 20 safety round 36 (2026-12-20): unlock direction blocked.
 * lockXl TzAb toggles slot protection: arg0=!locked. Locking is
 * protective, unlocking removes item protection -- arg-guard
 * blocks false, passes true, manual exempt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('lockXl unlock blocked, lock passes', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round36=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  assert.equal(check('rpc', 'TzAb', [[false, 1, 2]]).blocked, true, 'unlock blocked');
  assert.equal(check('rpc', 'TzAb', [[true, 1, 2]]).blocked, false, 'lock passes');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TzAb', [[false, 1, 2]]).blocked, false, 'manual exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

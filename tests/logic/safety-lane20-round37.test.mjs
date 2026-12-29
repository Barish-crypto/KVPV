/* Lane 20 safety round 37 (2026-12-20): paid slot open.
 * openXl TmeE caller checks ingot >= cfg cost, goldNotEnghAlert
 * when short -- opening xl slots costs ingot. Blocked purchase.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('openXl passes through while guard disabled, purchase set keeps op', async () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.ok(s.includes(`'TmeE'`), 'block missing TmeE');
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round37=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.ok(api.purchaseRpc.includes('TmeE'));
  assert.deepEqual(api.checkAuction('rpc', 'TmeE', [[1, 2]]), { blocked: false, reason: 'guard_disabled' });
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(api.checkAuction('rpc', 'TmeE', [[1, 2]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

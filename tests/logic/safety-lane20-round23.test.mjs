/* Lane 20 safety round 23 (2026-12-20): paid eudemon finish.
 * c2sSingleFinishEudemon TApN sits behind first-pay panels
 * (118 recharge / 677) -- paid instant finish. oneKeyFinishEudemon
 * TrWL has no client caller; blocked with it as the same family.
 * c2sFinishTask left open (task claim, no cost evidence).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['TApN', 'TrWL'];

test.skip('eudemon finish blocked purchase, manual exempt', async () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of OPS) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round23=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  for (const op of OPS)
    assert.equal(check('rpc', op, [[1]]).reason, 'purchase_rpc_blocked', op);
  assert.equal(check('rpc', 'TMUC', [[1]]).blocked, false, 'task finish stays open');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TApN', [[1]]).blocked, false, 'manual exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

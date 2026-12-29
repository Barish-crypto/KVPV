/* Lane 20 safety round 22 (2026-12-20): paid travel finish.
 * travelFinish TqjL finishes pet travel early paying ingot per
 * remaining minute (client computes cost from 90140001 balance,
 * goldNotEnghAlert when short). Dragon-boat cheer cap audited:
 * clone-only, in-race, drop<=200, 2000/day -- sound, unchanged.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('travelFinish blocked purchase, manual exempt', async () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.ok(s.includes(`'TqjL'`), 'block missing TqjL');
  assert.match(s, /cheerAllowed\+drop>2000/, 'dragon cap intact');
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round22=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  assert.equal(check('rpc', 'TqjL', [[1]]).reason, 'purchase_rpc_blocked');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TqjL', [[1]]).blocked, false, 'manual exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

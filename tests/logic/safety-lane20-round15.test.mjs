/* Lane 20 safety round 15 (2026-12-20): gamble/guess family.
 * guessPlayer Tbat: client checks ingot (90140001) against stage
 * consume and goldNotEnghAlert before sending -- KNB guess.
 * RunFruitMachine TWGY + ChoiceFruitMachineLucky TuNx: slot
 * machine run/lucky choice. startRunesDial T0xw: dial gamble.
 * ReqFightFourCampGuess TuNj left open: remain-count event guess,
 * no cost evidence in client.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['Tbat', 'TWGY', 'TuNx', 'T0xw'];

test('round15 ops in central block, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of OPS) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of OPS)
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

test('verdicts: guard disabled, round15 ops pass through, purchase set keeps ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round15=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of OPS) {
    assert.ok(api.purchaseRpc.includes(op), `purchase set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  assert.equal(check('rpc', 'TuNj', [[1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'Tbat', [[1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

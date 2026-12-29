/* Lane 20 safety round 3 (2026-12-20): value-transfer-out and
 * social-destructive RPCs mined from the client join the central
 * destructive block. GiveFriendFlower/giveGoodCard consume owned
 * items and transfer value to another player; quiteFt (quit fixed
 * team), transferFtLeader, kickMbOutFt, DeleteFriend and
 * RemoveTeacherStudentReplationship are irreversible social actions
 * no bot module sends. Trusted manual input stays exempt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ROUND3 = ['Tqjw', 'TWvG', 'T0JJ', 'TosJ', 'TrkJ', 'TWeN', 'TMUb'];

test('round3 gift-out/social-destructive RPCs in destructive set, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of ROUND3) assert.ok(s.includes(`'${op}'`), `destructive block missing ${op}`);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of ROUND3)
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

test('verdicts: guard disabled, round3 ops pass through, destructive set keeps ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round3=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of ROUND3) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op), { blocked: false, reason: 'guard_disabled' }, op);
  }
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'T0JJ').blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

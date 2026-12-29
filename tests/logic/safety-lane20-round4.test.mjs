/* Lane 20 safety round 4 (2026-12-20): marriage/guild/teacher
 * commitment RPCs mined from the client. Agreeing to a marriage
 * proposal (Tbah arg 1) is blocked while refusing (arg 2) passes;
 * BreakMarriage, proposeMarriage, ApplyTeacher, DealWithTeacherApply,
 * joinFct, applyFt and hdlJoinFt join the destructive block. No bot
 * module sends these; trusted manual input stays exempt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ROUND4 = ['TXXc', 'TrWJ', 'TWGE', 'TBBR', 'TAQi', 'TBkm', 'Tusm'];

test('round4 commitment RPCs in destructive set, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of [...ROUND4, 'Tbah']) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  assert.match(s, /marriage_agree_blocked/);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of [...ROUND4, 'Tbah'])
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

test('verdicts: guard disabled, round4 ops pass through, destructive set keeps ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round4=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of ROUND4) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op), { blocked: false, reason: 'guard_disabled' }, op);
  }
  assert.deepEqual(check('rpc', 'Tbah', [[123, 1]]), { blocked: false, reason: 'guard_disabled' });
  assert.equal(check('rpc', 'Tbah', [[123, 2]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'Tbah', [[123, 1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

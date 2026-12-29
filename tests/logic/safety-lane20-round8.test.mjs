/* Lane 20 safety round 8 (2026-12-20): wide-verb coverage.
 * Round 7 covered 142 danger-verb opcodes; the wider verb set
 * (auto/set/change/use/open/feed/upgrade/...) is 227 opcodes,
 * 10 blocked, 73 bot-referenced, 144 neither. Real holes in the
 * 144: native auto-agree toggles (TyFJ/TXHh team room, TzzK stars
 * secret invite), auto-use item TBBr (Ma Tay Don), native
 * auto-finish-task TWGX, identity changes Tucw setNameSex /
 * TuKm changeFactionName, inviting others (TadD/TXHr/TmDU/TtLs,
 * lane-19 boundary: never invite strangers), accepting fixed-team
 * invite/apply (ToNs/TqRJ arg 1; refuse arg 2 passes). Toggles
 * arg-guarded enable-only so disabling always passes.
 * Wide coverage blocked 10/227 -> 23/227, neither 144 -> 131.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const FULL = ['Tucw', 'TuKm', 'TadD', 'TXHr', 'TmDU', 'TtLs'];
const TOGGLE = ['TyFJ', 'TXHh', 'TzzK', 'TBBr', 'TWGX'];
const ACCEPT = ['ToNs', 'TqRJ'];

test('round8 ops in central block, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of [...FULL, ...TOGGLE, ...ACCEPT])
    assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of [...FULL, ...TOGGLE, ...ACCEPT])
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

test('verdicts: guard disabled, round8 ops pass through, full set keeps ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round8=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of FULL) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  for (const op of TOGGLE) {
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, `${op} enable`);
    assert.equal(check('rpc', op, [[0]]).blocked, false, `${op} disable`);
  }
  for (const op of ACCEPT) {
    assert.deepEqual(check('rpc', op, [[1, 9]]), { blocked: false, reason: 'guard_disabled' }, `${op} accept`);
    assert.equal(check('rpc', op, [[2, 9]]).blocked, false, `${op} refuse`);
  }
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'Tucw', [['x', 1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

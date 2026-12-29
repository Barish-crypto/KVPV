/* Lane 20 safety round 12 (2026-12-20): full-coverage remainder.
 * All 1320 named senders: 94 blocked in 02-scene, 374 bot-
 * referenced, 855 neither (471 get/info-ish, 384 action-y, mostly
 * progression/show). Social/account holes in the 384: agree
 * (TAFr/Tmvm/TrWW/TtJB/Tafu/TtrS), invite (TWee/TXXX/TmGU/TdSk/
 * Ttme/TrBQ/TMbY), apply/join (TMAC/TdjC/Tndk/TznV/TdjQ),
 * impeach/kick (TBkJ/TdjM), account binding (TbuS bindPhone,
 * TWcz/TBMy bind recall/old role), create team (TqSW/TrkB),
 * buy inspire (Tadt/Tdjs, button label "Mua"), blacklist add
 * TucV type 1 (remove type 2 passes).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DESTRUCTIVE = ['TAFr','Tmvm','TrWW','TtJB','Tafu','TtrS','TWee','TXXX','TmGU','TdSk','Ttme','TrBQ','TMbY','TMAC','TdjC','Tndk','TznV','TdjQ','TBkJ','TdjM','TbuS','TWcz','TBMy','TqSW','TrkB'];
const PURCHASE = ['Tadt', 'Tdjs'];
const OPS = [...DESTRUCTIVE, ...PURCHASE, 'TucV'];

test('round12 ops in central block, unused elsewhere', () => {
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

test('verdicts: guard disabled, round12 ops pass through, coverage sets keep ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round12=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of DESTRUCTIVE) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  for (const op of PURCHASE) {
    assert.ok(api.purchaseRpc.includes(op), `purchase set missing ${op}`);
    assert.deepEqual(check('rpc', op), { blocked: false, reason: 'guard_disabled' }, op);
  }
  assert.deepEqual(check('rpc', 'TucV', [[[9, 1]]]), { blocked: false, reason: 'guard_disabled' });
  assert.equal(check('rpc', 'TucV', [[[9, 2]]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TbuS', [[[1, 2]]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

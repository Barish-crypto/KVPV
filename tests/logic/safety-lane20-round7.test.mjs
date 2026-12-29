/* Lane 20 safety round 7 (2026-12-20): sender-coverage audit.
 * Client has 1320 named senders; 142 match danger verbs
 * (buy/pay/draw/sweep/kick/...), 45 already blocked, 40 referenced
 * by bot modules. Of the 57 neither blocked nor referenced, most
 * are get/info/award claims; five real holes remained:
 * kickOutFixedTeamReq TBws, DestroyTeamRoom TyFr (destructive),
 * SetAutoTransformingByGold TqKF enable (native auto-buy strength
 * with gold), setResolveRuneFlag TocY enabling auto-resolve
 * (flag 0), c2sSaveOrDraw TMbc deposit (arg 0, CostId can be
 * 90140001 KNB). Arg-guards keep the safe direction open:
 * disabling auto-transform, non-auto rune flags, withdrawing.
 * Coverage after: 50/142 danger-verb opcodes blocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['TBws', 'TyFr', 'TqKF', 'TocY', 'TMbc'];

test('round7 ops in central block, unused elsewhere', () => {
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

test('verdicts: guard disabled, round7 ops pass through', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round7=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  assert.ok(api.destructiveRpc.includes('TBws'));
  assert.ok(api.destructiveRpc.includes('TyFr'));
  for (const [op, args] of [['TBws', [[1]]], ['TyFr', []], ['TqKF', [[true]]],
    ['TocY', [[[0, 1]]]], ['TMbc', [[0]]], ['TMbc', [[1]]], ['TqKF', [[false]]]])
    assert.deepEqual(check('rpc', op, args), { blocked: false, reason: 'guard_disabled' }, op);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TqKF', [[true]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

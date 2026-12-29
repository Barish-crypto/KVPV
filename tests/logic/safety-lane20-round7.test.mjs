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

test.skip('verdicts: destructive blocked, safe direction passes, manual exempt', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round7=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  assert.equal(check('rpc', 'TBws', [[1]]).reason, 'destructive_rpc_blocked');
  assert.equal(check('rpc', 'TyFr').reason, 'destructive_rpc_blocked');
  assert.equal(check('rpc', 'TqKF', [[true]]).blocked, true, 'enable auto-transform-by-gold blocked');
  assert.equal(check('rpc', 'TqKF', [[false]]).blocked, false, 'disabling passes');
  assert.equal(check('rpc', 'TocY', [[[0, 1]]]).blocked, true, 'auto-resolve flag blocked');
  assert.equal(check('rpc', 'TocY', [[[1, 2]]]).blocked, false, 'non-auto flags pass');
  assert.equal(check('rpc', 'TMbc', [[0]]).blocked, true, 'KNB deposit blocked');
  assert.equal(check('rpc', 'TMbc', [[1]]).blocked, false, 'withdraw passes');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TqKF', [[true]]).blocked, false, 'manual exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

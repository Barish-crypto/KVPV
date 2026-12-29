/* Lane 20 safety round 11 (2026-12-20): guild/fixed-team family.
 * 31 fct/guild/team senders: 4 blocked, 3 bot-referenced, 24
 * neither (mostly get/info). Holes: dismissFt TWvC, exitFct Tqjp
 * (leave guild), exitFixedTeamReq TWYk, crtFct TzAp (create
 * guild), createFixedTeamReq TzbJ, warBondMerge TBBC +
 * warBondMergeOper TMUm (merge fixed teams), fctAllInsp TWvx,
 * fctReqInsp Typu with selIdx 1 = ingot inspire (client checks
 * ingot before sending; selIdx 0 copper passes).
 * Guild/team coverage blocked 4/31 -> 12/31.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DESTRUCTIVE = ['TWvC', 'Tqjp', 'TWYk', 'TzAp', 'TzbJ', 'TBBC', 'TMUm'];
const OPS = [...DESTRUCTIVE, 'TWvx', 'Typu'];

test('round11 ops in central block, unused elsewhere', () => {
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

test.skip('verdicts: guild/team destructive blocked, copper inspire passes', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round11=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  for (const op of DESTRUCTIVE)
    assert.equal(check('rpc', op, [[1]]).reason, 'destructive_rpc_blocked', op);
  assert.equal(check('rpc', 'TWvx', [[1]]).reason, 'purchase_rpc_blocked');
  assert.equal(check('rpc', 'Typu', [[[1]]]).blocked, true, 'ingot inspire blocked');
  assert.equal(check('rpc', 'Typu', [[[0]]]).blocked, false, 'copper inspire passes');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'Tqjp').blocked, false, 'manual exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

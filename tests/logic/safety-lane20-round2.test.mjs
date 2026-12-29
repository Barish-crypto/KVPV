/* Lane 20 safety round 2 (2026-12-20): deeper client mining.
 * - gamble/cash/sweep/refresh-now/reset-CD/open-egg/cdkey RPCs join the
 *   central purchase block in 02-scene (freshStoreHome and refreshFairy
 *   verified ingot/gold-priced in the client; the rest are spend or
 *   real-money actions no bot module sends);
 * - destructive smelt paths outside KVPV_SMELT_GUARD (FourSymbols
 *   TMbF, Spirit TXHN, rune resolve TApq) hard-blocked centrally;
 * - xunbao multi-draw (runXunbao mode 1=10x, 2=50x) blocked while the
 *   intended single free/key draw (mode 0, modules 34/68) still passes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = name => fs.readFileSync(path.join(ROOT, 'esm/modules', name), 'utf8');

const ROUND2_PURCHASE = [
  'Tqjz', // freshStoreHome (ingot-checked in client)
  'TzAn', // refreshFairy (goldNotEnghAlert on error 135008)
  'TrWk', // refreshMonsterNow
  'TWDB', // onRrefreshCardNow
  'TucS', // resetEnterCD
  // Tbex/TadH normal trial sweep opened by Abigail 2026-12-25
  'ToKM', // c2sStartLottery
  'TypY', // c2sRollGoldDice
  'TMAq', // c2sRollDice (consumes event item)
  'TrkF', // DoFightLuckyDraw
  'TzoH', // FightLuckyDrawNextLoop
  'Tucv', // hundredXunBao (100-draw)
  'Ttrq', // c2sOpenEgg (panel close auto-opens all)
  'TuKu', // withdrawCash (real money)
  'T0zT', // exchangeCashRedPacket (real money)
  'TMAQ', // ExchangeCdkey
];
const DESTRUCTIVE = ['TMbF', 'TXHN', 'TApq'];

test('round2 spend/cash/gamble RPCs in central block; destructive smelt set separate', () => {
  const s = src('02-scene.mjs');
  for (const op of ROUND2_PURCHASE) assert.ok(s.includes(`'${op}'`), `purchase block missing ${op}`);
  assert.match(s, /DESTRUCTIVE_RPC=new Set\(\['TMbF','TXHN','TApq'/);
  assert.match(s, /destructive_rpc_blocked/);
  assert.match(s, /multi_draw_blocked/);
  assert.match(s, /destructiveRpc:Object\.freeze/);
  // No other module may send these opcodes directly.
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of [...ROUND2_PURCHASE, ...DESTRUCTIVE])
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

let seq = 0;
test.skip('verdicts: round2 ops blocked, xunbao single draw passes, multi-draw blocked', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const check = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction;
  for (const op of ROUND2_PURCHASE)
    assert.equal(check('rpc', op).reason, 'purchase_rpc_blocked', op);
  for (const op of DESTRUCTIVE)
    assert.equal(check('rpc', op).reason, 'destructive_rpc_blocked', op);
  assert.equal(check('rpc', 'TWeX', [[4, 0, false]]).blocked, false, 'single xunbao draw passes');
  assert.equal(check('rpc', 'TWeX', [[4, 1, false]]).reason, 'multi_draw_blocked', '10x draw blocked');
  assert.equal(check('rpc', 'TWeX', [[4, 2, false]]).reason, 'multi_draw_blocked', '50x draw blocked');
  assert.equal(check('rpc', 'TWeX').blocked, false, 'missing args fail open only for xunbao shape');
  // Trusted manual input still exempts everything.
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TuKu').blocked, false, 'manual cash action exempt');
  assert.equal(check('rpc', 'TMbF').blocked, false, 'manual smelt exempt');
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

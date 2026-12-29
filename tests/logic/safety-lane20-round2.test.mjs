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
test('verdicts: guard disabled, round2 ops pass through, coverage sets keep ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of ROUND2_PURCHASE) {
    assert.ok(api.purchaseRpc.includes(op), `purchase set missing ${op}`);
    assert.deepEqual(check('rpc', op), { blocked: false, reason: 'guard_disabled' }, op);
  }
  for (const op of DESTRUCTIVE) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op), { blocked: false, reason: 'guard_disabled' }, op);
  }
  assert.deepEqual(check('rpc', 'TWeX', [[4, 0, false]]), { blocked: false, reason: 'guard_disabled' });
  assert.deepEqual(check('rpc', 'TWeX', [[4, 1, false]]), { blocked: false, reason: 'guard_disabled' });
  assert.deepEqual(check('rpc', 'TWeX', [[4, 2, false]]), { blocked: false, reason: 'guard_disabled' });
  // Trusted manual input also passes (same disabled verdict).
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TuKu').blocked, false);
  assert.equal(check('rpc', 'TMbF').blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});

/* Lane 20 (safety/account) round 1 pins.
 * 1. Spend halt must latch: 09-modes healSpuriousHalt used to clear ANY
 *    universal halt after 1.5s when the actor matched, including the
 *    02-scene KNB/Tien Ngoc spend watchdog halt -- automation resumed and
 *    could spend again. Halt setters now tag __KVPV_HALT_REASON and the
 *    heal only clears an explicit actor_changed halt.
 * 2. Purchase/pay RPCs mined from the client bundle (c2sBuy, c2sPay,
 *    c2sRechargeByXianCoin, buy* ...) were not blocked centrally; only
 *    auction opcodes were. Any native panel click / native auto reaching
 *    them spent premium currency. 02-scene net-send guard now blocks
 *    them too, with the same trusted-manual-input exception as auction.
 * 3. 22-confirm-popups: "Chi tieu 0" plus another cost (Tieu ton ...
 *    Tien Ngoc, Phi: 100) used to auto-agree because paidText missed
 *    those words; an agree label "Dong y (-100)" (cost in the button)
 *    also passed. Both fail closed now; "Mien phi" stays free.
 *   node --test tests/logic/safety-lane20-round1.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const mod = n => fs.readFileSync(path.join(ROOT, 'esm/modules/' + n), 'utf8');

test('spend halt latches: heal only clears actor_changed halts', () => {
  const scene = mod('02-scene.mjs');
  assert.match(scene, /__KVPV_HALT_REASON='spend_decrease_'\+key/);
  assert.match(scene, /__KVPV_SPEND_HALTED=true/);
  // 04-engine (the actor_changed halt setter) was deleted: no module may
  // tag a halt actor_changed anymore, so the 09 heal can never clear a
  // halt that exists today (only the latched spend halt remains).
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(n => n.endsWith('.mjs')))
    assert.ok(!mod(f).includes("__KVPV_HALT_REASON='actor_changed'"),
      f + ' must not tag a healable actor_changed halt');
  const modes = mod('09-modes.mjs');
  assert.match(modes, /__KVPV_SPEND_HALTED===true/);
  assert.match(modes, /__KVPV_HALT_REASON!=='actor_changed'/);
  // The heal must check the latch before clearing the universal flag.
  const heal = modes.slice(modes.indexOf('function healSpuriousHalt'));
  assert.ok(heal.indexOf('__KVPV_SPEND_HALTED') < heal.indexOf('__KVPV_UNIVERSAL_HALTED=false'),
    'spend latch checked before any halt clear');
});

test('purchase/pay RPCs hard-blocked centrally in 02-scene', () => {
  const s = mod('02-scene.mjs');
  const list = s.match(/PURCHASE_RPC=new Set\(\[([^\]]+)\]\)/)?.[1] ?? '';
  for (const op of ['Tzbh', 'TbMF', 'TXtd', 'TrMw', 'TMAJ', 'Tafh', 'T0zM',
    'Tucc', 'TWeB', 'TMAr', 'TXiv', 'TWec', 'Tqjb', 'TBMi', 'TtxK', 'Ttxp',
    'TucN', 'TMAa', 'TWeS', 'TAps', 'TBwd', 'TtzJ', 'ToCJ'])
    assert.ok(list.includes(`'${op}'`), `purchase opcode ${op} blocked`);
  assert.match(s, /purchase_rpc_blocked/);
  assert.match(s, /'spend\.blocked'/);
  assert.match(s, /purchaseRpc:Object\.freeze/);
  // No KVPV module may send these opcodes directly either.
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules'))) {
    const src = mod(f);
    for (const op of ['Tzbh', 'Tafh', 'T0zM', 'TXtd'])
      assert.ok(!src.includes(`'${op}'`) || f === '02-scene.mjs',
        `${f} must not reference purchase opcode ${op}`);
  }
});

// --- 22-confirm-popups behavioral harness (same shape as smoothness) ---
const ACTOR = '12345';
let seq = 0, timeouts = [], intervals = [];
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
const runTimeouts = () => { const t = timeouts; timeouts = []; for (const x of t) x.fn(); };

async function confirmClicks(text, label = 'Đồng ý') {
  timeouts = []; intervals = [];
  globalThis.KVPV_CONFIRM_POPUPS = undefined;
  let clicks = 0;
  const panel = {
    parent: {}, visible: true, destroyed: false, title: 'Xác nhận',
    contentTxt: { text },
    okBtn: { label, visible: true, event: () => { clicks++; } },
    _aBn() { clicks++; },
    _oBn: { run() {} },
  };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR } } }, _Ic: { _aQ: { ins: {} } } };
  globalThis._ft = { _Y4n: { ins: {
    open() {}, close() {},
    isOpened: id => id === 12,
    getPanelById: id => (id === 12 ? panel : null),
    getDialogById: () => null,
    openTable: { 12: {} },
  } } };
  const m = await import(pathToFileURL(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs')).href + '?v=' + (++seq));
  m.initialize();
  runTimeouts();
  const status = globalThis.KVPV_CONFIRM_POPUPS.status();
  globalThis.KVPV_CONFIRM_POPUPS.stop();
  return { clicks, status };
}

test('22: chi-tieu-0 with a second cost never auto-agrees', async () => {
  for (const text of [
    'Chiến đấu hàng loạt? Chi tiêu 0, tiêu tốn 5 Tiên Ngọc',
    'Tiếp tục? Chi tiêu 0. Phí: 100',
    'Chi tiêu 0, sử dụng vật phẩm Lệnh Bài x1',
    'Chi tiêu 0, giá mua 200 Kim Cương',
  ]) {
    const { clicks, status } = await confirmClicks(text);
    assert.equal(clicks, 0, `must not agree: ${text}`);
    assert.equal(status.skipped[0]?.reason, 'potential_currency_cost', text);
  }
});

test('22: genuinely free confirm still agrees; cost in button label blocks', async () => {
  let r = await confirmClicks('Miễn phí! Chi tiêu 0');
  assert.equal(r.clicks, 1, 'mien phi + chi tieu 0 is free');
  r = await confirmClicks('Chiến đấu hàng loạt? Chi tiêu 0', 'Đồng ý (5)');
  assert.equal(r.clicks, 1, 'countdown label still agrees');
  r = await confirmClicks('Chiến đấu hàng loạt? Chi tiêu 0', 'Đồng ý (-100)');
  assert.equal(r.clicks, 0, 'large negative figure in agree label is a cost, never auto-agree');
  r = await confirmClicks('Chiến đấu hàng loạt? Chi tiêu 0', 'Đồng ý (-1)');
  assert.equal(r.clicks, 1, 'countdown overshoot (-1) still agrees');
});

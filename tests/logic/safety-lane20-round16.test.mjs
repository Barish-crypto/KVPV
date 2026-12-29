/* Lane 20 safety round 16 (2026-12-20): ad-reward + popup label.
 * onWatchVideoEnd Ttzd / onWatchVideoAdvertisementEnd TmcJ fire
 * only after a real ad callback (adRewarded / showVideoAd success);
 * a bot sending them fakes ad views (fraud/ban risk). adExchg TBhj
 * exchanges materials at a price. All blocked; manual exempt so a
 * real watch by Abigail still claims.
 * 22 popup: agree label "Dong y (100)" positive large figure was
 * treated as countdown and auto-agreed; countdowns are small or
 * overshoot negative, so positive >60 now skips as cost.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['Ttzd', 'TmcJ', 'TBhj'];

test('round16 ad ops in central block, unused elsewhere', () => {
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

const ACTOR = '12345';
let seq = 0, timeouts = [], intervals = [];
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
const runTimeouts = () => { const t = timeouts; timeouts = []; for (const x of t) x.fn(); };

async function confirmClicks(text, label) {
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
  const m = await import(pathToFileURL(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs')).href + '?r16=' + (++seq));
  m.initialize();
  runTimeouts();
  const status = globalThis.KVPV_CONFIRM_POPUPS.status();
  globalThis.KVPV_CONFIRM_POPUPS.stop();
  return { clicks, status };
}

test('22: large positive figure in agree label never auto-agrees', async () => {
  let r = await confirmClicks('Chiến đấu hàng loạt? Chi tiêu 0', 'Đồng ý (100)');
  assert.equal(r.clicks, 0, 'positive 100 in label is a price, not countdown');
  assert.equal(r.status.skipped[0]?.reason, 'potential_currency_cost');
  r = await confirmClicks('Chiến đấu hàng loạt? Chi tiêu 0', 'Đồng ý (5)');
  assert.equal(r.clicks, 1, 'small countdown still agrees');
});

test('verdicts: guard disabled, ad-reward ops pass through', async () => {
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round16=1');
  mod.initialize();
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of OPS) {
    assert.ok(api.purchaseRpc.includes(op), `purchase set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'Ttzd').blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.setTimeout = realSetTimeout;
});

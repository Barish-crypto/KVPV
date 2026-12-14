/* Offline: smoothness + guard fixes from the 2026-12-14 supervised session.
 * 22-confirm-popups: Dung Luyện pressed only with smelt-guard-eligible
 * gear (native handler never run raw), dismissed when none eligible,
 * only explicit "Chi tiêu 0" is free, positive chi-tieu blocks, skipped
 * popups are cached instead of re-normalized every 200ms poll.
 * 74-tien-ton: adaptive poll (250ms inside 19:30-19:45, <=30s outside,
 * wake at window start) instead of a fixed 1s poll all day:
 * ~86,400 ticks/day -> ~2,800 idle + 3,600 in-window, and in-window
 * state-detection latency ~500ms avg -> ~125ms avg.
 * 23-beast-island: death-confirm 5s->2s, unseen grace 10s->6s, exit
 * retry 15s->8s, 16ms combat tick only while a boss is actually active.
 *   node --test tests/logic/smoothness-session.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let seq = 0;
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  mod.initialize();
};

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timeouts = [], intervals = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
const runTimeouts = () => { const t = timeouts; timeouts = []; for (const x of t) x.fn(); };

function confirmSetup(panel) {
  timeouts = []; intervals = [];
  globalThis.KVPV_CONFIRM_POPUPS = undefined;
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: ACTOR } } },
    _Ic: { _aQ: { ins: panel.bag } },
  };
  const manager = {
    open() {}, close() {},
    isOpened: id => id === 12,
    getPanelById: id => (id === 12 ? panel.panel : null),
    getDialogById: () => null,
    openTable: { 12: {} },
  };
  globalThis._ft = { _Y4n: { ins: manager } };
}
function makePanel(text, extra = {}) {
  let clicks = 0;
  const panel = {
    parent: {}, visible: true, destroyed: false, title: 'Xác nhận',
    contentTxt: { text },
    okBtn: { label: 'Đồng ý', visible: true, event: () => { clicks++; } },
    _aBn() { clicks++; },
    _oBn: { run() {} },
    ...extra,
  };
  return { panel, bag: extra.bag, clicks: () => clicks };
}

test('22: Dung Luyện pressed only with guard-eligible gear, else dismissed', async () => {
  // Rows [itemId,count,uid]: stage=(id/1e5)%100, star=(id/1e3)%10-1.
  const low = [905001, 1, 'u-low'];    // Bậc 9 sao 0: eligible
  const high = [1405001, 1, 'u-high']; // Bậc 14: kept
  let sent = null, closed = 0, handlerRan = 0;
  const bag = {
    quickOneKeyFusion() { handlerRan++; },
    getCanFusionItems: () => [low, high],
  };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] === 'u-low') };
  let p = makePanel('Sức chứa túi không đủ, Dung luyện nhanh?', { bag });
  p.panel._oBn = { method: bag.quickOneKeyFusion, caller: bag, run() { handlerRan++; } };
  confirmSetup(p);
  globalThis._Ba._Ic._oJ = { instance: { c2sOneKeyFusion: ids => { sent = ids; } } };
  globalThis._ft._Y4n.ins.close = () => { closed++; };
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(handlerRan, 0, 'native handler (unfiltered list) never runs');
  assert.deepEqual(sent, ['u-low'], 'only guard-eligible uid sent');
  assert.equal(closed, 1, 'popup closed after pressing');
  assert.equal(globalThis.KVPV_CONFIRM_POPUPS.status().reason, 'fusion_guard_pressed');
  globalThis.KVPV_CONFIRM_POPUPS.stop();

  // Nothing eligible: dismiss without sending, so it stops reappearing.
  sent = null; closed = 0;
  globalThis.KVPV_SMELT_GUARD = { filter: () => [] };
  p = makePanel('Sức chứa túi không đủ, Dung luyện nhanh?', { bag });
  p.panel._oBn = { method: bag.quickOneKeyFusion, caller: bag, run() { handlerRan++; } };
  confirmSetup(p);
  globalThis._Ba._Ic._oJ = { instance: { c2sOneKeyFusion: ids => { sent = ids; } } };
  globalThis._ft._Y4n.ins.close = () => { closed++; };
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(sent, null, 'nothing sent when no eligible gear');
  assert.equal(closed, 1, 'popup dismissed');
  assert.equal(globalThis.KVPV_CONFIRM_POPUPS.status().reason, 'fusion_no_eligible_dismissed');
  globalThis.KVPV_CONFIRM_POPUPS.stop();
  globalThis.KVPV_SMELT_GUARD = undefined;
});

test('22: positive Chi tiêu blocks; explicit Chi tiêu 0 confirms', async () => {
  let p = makePanel('Chiến đấu hàng loạt? Chi tiêu 500');
  confirmSetup(p);
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(p.clicks(), 0, 'chi tieu 500 must block');
  assert.equal(globalThis.KVPV_CONFIRM_POPUPS.status().skipped[0]?.reason, 'potential_currency_cost');
  // Second poll hits the skip cache and keeps the same verdict.
  intervals.at(-1).fn();
  assert.equal(p.clicks(), 0);
  assert.equal(globalThis.KVPV_CONFIRM_POPUPS.status().skipped[0]?.reason, 'potential_currency_cost');
  globalThis.KVPV_CONFIRM_POPUPS.stop();

  p = makePanel('Chiến đấu hàng loạt? Chi tiêu 0');
  confirmSetup(p);
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(p.clicks(), 1, 'chi tieu 0 is explicitly free');
  globalThis.KVPV_CONFIRM_POPUPS.stop();
});

test('74: adaptive poll sleeps outside window, fast inside, wakes at 19:30', async () => {
  const RealDate = Date;
  let nowMs = RealDate.UTC(2026, 11, 14, 11, 0, 0); // 18:00 VN
  class FakeDate extends RealDate {
    constructor(...a) { super(...(a.length ? a : [nowMs])); }
    static now() { return nowMs; }
  }
  globalThis.Date = FakeDate;
  try {
    timeouts = []; intervals = [];
    globalThis.KVPV = {};
    globalThis.KVPV_TIEN_TON_AUTO = undefined;
    globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'rảnh' }) };
    globalThis._Ba = {
      _rJ: { _O$: { ins: { actorId: ACTOR } } },
      _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false, joinAwardStates: [] } },
              _hst: { inst: { getTti() {}, getTtiJoinAward() {} } } },
      _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 0] } } },
      _$a: { _yo: { ins: { intoSce: [1] } }, SceneUtil: { isCommonScene: true } },
      _cm: { _vJ: { ins: { matState: 2 } } },
    };
    globalThis._C = { _Mn: { _Cn: { currentID: 1 } } };
    globalThis._ft = { _Y4n: { ins: { getPanelById: () => null, getDialogById: () => null, isOpened: () => false, open() {} } } };
    await load('74-tien-ton-native-auto.mjs');
    const api = globalThis.KVPV_TIEN_TON_AUTO;
    api.start();
    assert.equal(api.status().nextDelayMs, 30000, '18:00 VN: idle sleep capped at 30s');
    assert.equal(timeouts.at(-1).ms, 30000);
    api.stop();

    nowMs = RealDate.UTC(2026, 11, 14, 12, 29, 30); // 19:29:30 VN
    api.start();
    assert.equal(api.status().nextDelayMs, 250, 'minute before window: wake precisely');
    api.stop();

    nowMs = RealDate.UTC(2026, 11, 14, 12, 35, 0); // 19:35 VN, inside window
    api.start();
    assert.equal(api.status().withinHours, true);
    assert.equal(api.status().nextDelayMs, 250, 'inside window: fast poll');
    api.stop();
  } finally { globalThis.Date = RealDate; }
});

test('23: beast-island waits tightened, combat tick gated on active boss', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/23-beast-island.mjs'), 'utf8');
  assert.match(src, /INFINITE_EXIT_RETRY_MS=8000/);
  assert.match(src, /INFINITE_UNSEEN_GRACE_MS=6000/);
  assert.match(src, /now-state\.diedAt\[key\]>=2000/);
  assert.match(src, /bossActive\|\|B\.guard\)basicBossTick\(\)/);
  assert.doesNotMatch(src, /=>\{basicBossTick\(\);/);
});

/* Offline logic tests: red-dot pending rhythm (F2-F5).
 * Pending ACK before priority early-returns, 1s pending timer without
 * forcing the 10s model scan, stage-flow vs blocking red, blocked-by-
 * signature escape (backoff retry bound + 05:00 logic-day expiry),
 * scan-failed != red-clear, navigator/bag/login-streak pending deadlines.
 * Fake window/model/rpc/timers/clock. No game.
 *   node --test tests/logic/red-dot-pending.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
// 2026-12-14 10:00 Asia/Saigon (logic day 2026-12-14, resets 05:00 VN).
let now = Date.UTC(2026, 11, 14, 3, 0, 0);
Date.now = () => now;
const advance = ms => { now += ms; };

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [];
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };

let eventHold = false, stageStarts = 0;
globalThis.KVPV_DAILY = {
  config: {},
  quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => eventHold ? { eventPriority: true, job: 'fixed' } : {},
  tuVuotCanRun: () => true,
  tuVuotProgressTick: () => {},
  tuVuotIdle: () => { stageStarts++; return true; },
};
const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
});
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href);
  timers = [];
  mod.initialize();
  return timers;
};

test('44 navigator: pending ACK deadline expires instead of wedging', async () => {
  globalThis._Ba = baseBa();
  globalThis.KVPV_RED_NAVIGATOR = {
    _handoff: () => ({ actor: ACTOR, opened: null, pending: { kind: 'strength', before: 'x' }, pendingAt: now, confirmed: 0 }),
    stop: () => {},
  };
  await load('44-red-navigator.mjs');
  const api = globalThis.KVPV_RED_NAVIGATOR;
  assert.equal(api.status().pending, true);
  assert.equal(api.status().reason, 'waiting_existing_worker_ack');
  advance(61000); api.sync();
  assert.equal(api.status().pending, false, 'pending dropped after deadline');
  assert.notEqual(api.status().reason, 'waiting_existing_worker_ack');
  api.stop();
});

test('57 free daily bag: pending deadline clears, no permanent no-retry', async () => {
  globalThis._Ba = { ...baseBa(),
    _Iwt: { _Dwt: { instance: { getCurBuyNum: () => 0 } }, _rLt: { instance: { _uLt: () => {} } } } };
  globalThis._ft = { _AY: { ins: { _PY: {} } } };
  globalThis.KVPV_FREE_DAILY_BAG = {
    _handoff: () => ({ actor: ACTOR, pending: { id: 1, itemId: 2, used: 0, at: now }, confirmed: 0 }),
    stop: () => {},
  };
  await load('57-free-daily-bag.mjs');
  const api = globalThis.KVPV_FREE_DAILY_BAG;
  advance(11000); api.sync();
  assert.ok(api.status().pending, 'still waiting inside deadline');
  assert.equal(api.status().reason, 'waiting_ack_no_retry');
  advance(50000); api.sync();
  assert.equal(api.status().pending, null, 'pending cleared after 60s deadline');
  api.stop();
});

test('67 login streak: pending deadline allows bounded retry, then locks', async () => {
  let claims = 0;
  const model = { getAwardState: () => 1, getStateList: () => [[7, 1]], getEndTime: () => 9999999999 };
  globalThis._Ba = { ...baseBa(),
    __1: { sea_contue_login: { _k1: { instance: model }, FitActIdToDatas: { 55: [] }, FitActIdToDatasHQ: {} } },
    _IY: { _WRt: { ins: { getFestivalContinuityLoginReward: () => { claims++; }, getFestivalContinuityLoginInfo: () => {} } },
           _BY: { ins: { getActIsOpen: () => true } } } };
  globalThis._Sa = { svrTime: 1000 };
  delete globalThis.KVPV_LOGIN_STREAK;
  await load('67-login-streak.mjs');
  const api = globalThis.KVPV_LOGIN_STREAK;
  assert.equal(claims, 1, 'initial claim sent');
  assert.equal(api.status().pending.length, 1);
  for (let i = 0; i < 2; i++) {
    advance(61000); api.sync();
    assert.equal(claims, 2 + i, 'bounded retry after ACK deadline');
    assert.equal(api.status().pending.length, 1);
  }
  advance(61000); api.sync();
  assert.equal(claims, 3, 'retry budget exhausted: no fourth send');
  assert.equal(api.status().pending.length, 0, 'pending not wedged');
  api.stop();
});

test('01 red-dot: pending before holds, 1s timer, blocked escape, scan-failed, stage grace', async () => {
  const reds = new Set([257]);
  const rp = { _Uu: new Map([[257, 1]]), getRpKeyState: id => reds.has(id) };
  const checkin = { signState: 1, signNum: 1, dayNum: 1 };
  let sends = 0;
  globalThis._Ba = { ...baseBa(),
    _Xo: { _Ko: { instance: rp } },
    _BI: { _ugt: { ins: checkin } } };
  globalThis._v = { ins: { send: () => { sends++; } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const all = [...started, ...timers];
  const pendingTimer = all.filter(t => t.ms === 1000).at(-1);
  const stageTimer = all.filter(t => t.ms === 1000).at(-2);
  assert.ok(all.some(t => t.ms === 10000), 'main 10s tick kept');
  assert.ok(pendingTimer && stageTimer && pendingTimer !== stageTimer, 'separate 1s pending + stage timers');
  assert.equal(sends, 1, 'checkin claim sent once on start tick');
  assert.ok(api.status().pending.some(p => p.id === 'dailyCheckin257'));

  // Pending ACK is reconciled during a priority hold, via the 1s timer,
  // without forcing extra model scans.
  eventHold = true; checkin.signState = 2;
  const scans = api.status().timing.inspectScans;
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().confirmed, 1, 'ACK processed despite event hold');
  assert.equal(api.status().pending.length, 0);
  advance(1000); pendingTimer.fn();
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().timing.inspectScans, scans, 'pending timer does not spam inspectRed');

  // Send again, let ACK time out under hold -> blocked; bounded backoff retry.
  eventHold = false; checkin.signState = 1;
  advance(10000); api.sync();
  assert.equal(sends, 2, 'second claim sent');
  eventHold = true;
  advance(31000); pendingTimer.fn();
  assert.equal(api.status().pending.length, 0, 'pending timed out under hold');
  advance(1000); pendingTimer.fn(); // stamp blocked
  eventHold = false;
  advance(601000); api.sync();
  assert.equal(sends, 3, 'blocked cleared after backoff, bounded retry sent');

  // Exhaust the per-day retry budget: two more timeout/retry cycles, then lock.
  for (let cycle = 0; cycle < 2; cycle++) {
    advance(31000); pendingTimer.fn();
    advance(1000); pendingTimer.fn();
    advance(601000); api.sync();
  }
  assert.equal(sends, 4, 'one more retry within budget');
  advance(31000); pendingTimer.fn();
  advance(1000); pendingTimer.fn();
  advance(601000); api.sync();
  assert.equal(sends, 4, 'retry budget exhausted for this logic day');

  // Logic-day rollover (05:00 VN = 22:00 UTC) clears the blocked lock.
  now = Date.UTC(2026, 11, 14, 22, 0, 1);
  api.sync();
  assert.equal(sends, 5, 'blocked expired on new logic day, claim retried');

  // Scan-failed is unknown, not red-clear: no false ACK, red set kept.
  const confirmedBefore = api.status().confirmed;
  globalThis._Ba._Xo = undefined;
  advance(10001); api.sync();
  assert.equal(api.status().confirmed, confirmedBefore, 'no false ACK on scan failure');
  assert.ok(api.status().pending.some(p => p.id === 'dailyCheckin257'), 'pending survives scan failure');
  assert.ok(api.blockingRedIds().includes(257), 'blocking kept from last known scan');
  assert.equal(api.status().redScanReady, false);

  // Real red-clear on a healthy scan ACKs.
  reds.delete(257); rp._Uu = new Map();
  globalThis._Ba._Xo = { _Ko: { instance: rp } };
  advance(10001); api.sync();
  assert.equal(api.status().confirmed, confirmedBefore + 1, 'real red-clear ACKs');
  assert.equal(api.status().redScanReady, true);

  // Stage flow: fresh blocking red (118, fallback handler) delays Tu Vuot
  // for the bounded grace window, then stage may start.
  reds.add(118); rp._Uu = new Map([[118, 1]]);
  advance(10001);
  assert.ok(api.blockingRedIds().includes(118));
  const startsBefore = stageStarts;
  advance(1000); stageTimer.fn();
  assert.equal(stageStarts, startsBefore, 'Tu Vuot held by fresh blocking red');
  assert.match(api.status().stageFlow.reason, /waiting_blocking_red_dot_118/);
  advance(31000); stageTimer.fn();
  assert.equal(stageStarts, startsBefore + 1, 'grace bounded: stage starts after 30s');
  api.stop();
});

/* Offline: dung luyện ACK by sent UIDs + ACK-chain across smelt types.
 * A new drop joining the eligible list must not clear pending (old code
 * acked on any signature change and re-sent the still-present batch);
 * after a real ACK the next smelt type sends on the same 1s pending tick
 * instead of waiting for the next 30s probe. Throwing native list/guard
 * fails closed instead of aborting the pending sweep.
 *   node --test tests/logic/reddot-smelt-ack-ids.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2026, 11, 14, 3, 0, 0); // 10:00 VN
Date.now = () => now;
const advance = ms => { now += ms; };
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [], seq = 0;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, timeout: true }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_DAILY = {
  config: {},
  quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => ({}),
  tuVuotCanRun: () => true, tuVuotProgressTick: () => {}, tuVuotIdle: () => true,
};
const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _Xo: { _Ko: { instance: { _Uu: new Map(), getRpKeyState: () => false } } },
});
const load = async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  return timers;
};
const row = uid => [500000007, 1, uid];

test('smelt: ACK needs sent UIDs gone; next type chains on ACK tick', async () => {
  let equip = [row(101)], holy = [row(201)], pet = [row(301)];
  const sends = { equip: [], holy: [], pet: [] };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => pet } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.equip.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: arg => sends.pet.push(arg) } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.deepEqual(sends.equip, [[101]], '30s probe sends equip first');
  assert.deepEqual(sends.holy, [], 'holy waits for equip ACK');
  assert.equal(api.status().smelt.holy.reason, 'waiting_other_smelt_ack');

  // New drop joins while 101 still present: not an ACK, no re-send.
  equip = [row(101), row(102)];
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.equip.pending, true, 'signature change alone is not ACK');
  assert.deepEqual(sends.equip, [[101]], 'batch not re-sent');
  assert.deepEqual(sends.holy, [], 'holy still waits');

  // 101 gone (102 remains): real ACK, holy chains immediately.
  equip = [row(102)];
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.equip.pending, false);
  assert.deepEqual(sends.holy, [[201]], 'holy sent on ACK tick, not next 30s probe');
  assert.deepEqual(sends.pet, [], 'pet waits for holy ACK');

  holy = [];
  advance(1000); pendingTimer.fn();
  assert.deepEqual(sends.pet, [[[301]]], 'pet sent on holy ACK tick');

  pet = [];
  advance(3000); pendingTimer.fn();
  assert.equal(api.status().smelt.pet.pending, false);
  assert.deepEqual(sends.equip, [[101], [102]], 'remaining equip item chains after pet ACK');
  api.stop();
});

test('smelt: throwing native list fails closed, tick survives', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => { throw new Error('scene_transition'); }, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => { throw new Error('must not send'); } } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.equip.reason, 'smelt_list_error');
  assert.equal(api.status().smelt.equip.pending, false);
  assert.notEqual(api.status().reason, 'error', 'dispatcher tick not aborted');
  api.stop();
});

test('smelt: status diagnostics + remainingWork slice without lit red dot', async () => {
  let equip = [row(101), row(102)], holy = [], pet = [];
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => pet } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.deepEqual(sends, [[101, 102]]);
  let st = api.status().smelt.equip;
  assert.equal(st.readyItems, 2, 'cached ready count in status');
  assert.equal(st.blocked, false);
  assert.ok(st.nextProbeInMs > 0 && st.nextProbeInMs <= 30000, 'next probe countdown');
  // In-flight ACK is actionable remaining work even with no lit red dot.
  let items = api.redRemainingWork().items;
  let slice = items.find(i => i.id === 'smelt_equip');
  assert.ok(slice, 'smelt slice present');
  assert.equal(slice.state, 'actionable');
  assert.equal(slice.reason, 'waiting_smelt_ack');
  assert.ok(api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip').pendingAgeMs >= 0);

  // ACK lands, one new item ready but cooldown/probe not due: deferred,
  // never actionable (must not block far-ring entry forever).
  equip = [row(103)];
  advance(1000); pendingTimer.fn();
  st = api.status().smelt.equip;
  assert.equal(st.pending, false);
  assert.ok(st.lastAckAt > 0, 'lastAckAt recorded');
  items = api.redRemainingWork().items;
  slice = items.find(i => i.id === 'smelt_equip');
  assert.ok(slice, 'ready items still visible without red dot');
  assert.equal(slice.state, 'deferred');
  assert.match(slice.reason, /smelt_items_ready_1/);
  assert.ok(slice.nextAt >= now, 'deferred carries nextAt');
  api.stop();
});

test('pending sweep: throwing handler isolated, stuck pending self-parks', async () => {
  // Baseline tự động hoá toàn bộ: inventoryUse pending throws on every
  // sweep (native bag getter broken). Smelt ACK behind it must still land,
  // and the stuck pending must park itself after the backstop deadline
  // instead of waiting for a human reload.
  let equip = [row(101)];
  const reds = new Set([118]);
  let bagRows = [[777, 2, 9001, 0, 0, [0, 0, 0]]];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._et = {
    getCfgById: () => [777, 'Đan Hồi Phục', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    getTypeById: () => 2,
  };
  globalThis._Ba = { ...baseBa(),
    _Xo: { _Ko: { instance: { _Uu: new Map([[118, 1]]), getRpKeyState: id => reds.has(id) } } },
    _Ic: {
      _aQ: { ins: {
        isBagInited: true,
        getItemsByBagType: () => bagRows,
        getCanFusionItems: () => equip,
        getAnmlFusions: () => [],
      } },
      BeiBaoTool: { checkItemCanUseOrNotice: () => true },
      _oJ: { instance: { c2sUseBagItem: () => {}, c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.equal(api.status().inventoryUse.pending, true, 'inventory use sent');
  assert.equal(api.status().smelt.equip.pending, true, 'smelt sent');

  // Bag getter breaks; smelt ACK (101 gone) sits behind inventoryUse.
  bagRows = null;
  globalThis._Ba._Ic._aQ.ins.getItemsByBagType = () => { throw new Error('bag_broken'); };
  equip = [];
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.equip.pending, false, 'smelt ACK not starved by throwing handler');
  assert.equal(api.status().inventoryUse.pending, true, 'stuck pending still waiting inside backstop');

  advance(91000); pendingTimer.fn();
  const inv = api.status().inventoryUse;
  assert.equal(inv.pending, false, 'stuck pending parked itself, no human needed');
  assert.equal(inv.reason, 'pending_error_timeout_no_retry');
  api.stop();
  delete globalThis._et;
});

test('smelt: ACK event before native list refresh is not stale-blocked', async () => {
  // Native holy list (_Ltt) rebuilds 2s after the bag change
  // (setSmeltRank -> Laya.timer.once(2000)); the 5765 ACK event lands
  // first while sent UIDs are still listed. That is refresh lag.
  let holy = [row(201)];
  const sends = [], ackCallbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: {
    on: (event, owner, cb) => { ackCallbacks[event] = cb; },
    off: () => {},
  } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.deepEqual(sends, [[201]], 'holy sent on probe');
  ackCallbacks[5765](); // server ACK, native list not yet rebuilt
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.holy.pending, true, 'refresh lag keeps waiting');
  assert.equal(api.status().smelt.holy.blocked, false, 'not parked as stale');
  assert.equal(api.status().smelt.holy.reason, 'waiting_ack_list_refresh');
  holy = []; // native rebuild lands
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.holy.pending, false, 'ACK completes when UIDs leave list');
  assert.equal(api.status().smelt.holy.reason, 'server_inventory_acknowledged');
  api.stop();
});

test('smelt: bag-change event 5078 probes early instead of 30s scan', async () => {
  let equip = [];
  const sends = [], callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: {
    on: (event, owner, cb) => { callbacks[event] = cb; },
    off: () => {},
  } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.equal(typeof callbacks[5078], 'function', 'bag listener installed');
  assert.equal(typeof callbacks[5074], 'function', 'bag-init listener installed');
  assert.deepEqual(sends, [], 'nothing to smelt yet');

  equip = [row(101)]; // loot lands, bag type 1 changes
  callbacks[5078]([1]);
  advance(1000); pendingTimer.fn();
  assert.deepEqual(sends, [[101]], 'probed ~1s after bag change, not 30s');

  // Unrelated bag type must not trigger a probe.
  callbacks[5081](); // equip ACK event; list still shows 101 (refresh lag)
  equip = [];
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.equip.pending, false, 'ACK landed');
  equip = [row(102)];
  callbacks[5078]([0]); // prop bag only
  advance(2000); pendingTimer.fn();
  assert.deepEqual(sends, [[101]], 'prop-bag change does not probe smelt');
  callbacks[5074](); // bag init (login/reconnect) probes after holy rebuild
  advance(3000); pendingTimer.fn();
  assert.deepEqual(sends, [[101], [102]], 'bag-init probes smelt');
  api.stop();
});

test('dispatch: throwing direct call does not starve later handlers', async () => {
  // mailModel() reads _Ba._dYt._rpn.ins in tick() before dispatch; a
  // throwing native getter there used to abort the whole tick, so the
  // lit red-dot handlers behind it never dispatched.
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._et = {
    getCfgById: () => [777, 'Đan Hồi Phục', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    getTypeById: () => 2,
  };
  const ba = baseBa();
  Object.defineProperty(ba, '_dYt', { get() { throw new Error('mail_broken'); } });
  ba._Xo = { _Ko: { instance: { _Uu: { 118: true }, getRpKeyState: id => id === 118 } } };
  ba._Ic = {
    _aQ: { ins: {
      isBagInited: true,
      getItemsByBagType: () => [[777, 2, 9001, 0, 0, [0, 0, 0]]],
      getCanFusionItems: () => [], getAnmlFusions: () => [],
    } },
    BeiBaoTool: { checkItemCanUseOrNotice: () => true },
    _oJ: { instance: { c2sUseBagItem: (...a) => sends.push(a), c2sOneKeyFusion: () => {} } },
  };
  ba._MT = { immortalsEquipSb: {
    _Mtt: { ins: { getSmeltRank: () => [] } },
    _xtt: { ins: { oneKeySmelt: () => {} } },
  } };
  ba._Ol = { _C0n: { ins: { oneKeyResolve: () => {} } } };
  globalThis._Ba = ba;
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(sends.length, 1, 'inventory handler dispatched despite throwing mail model');
  api.stop();
  delete globalThis._et;
});

test('inspectRed: dark RP ids skip native getRpKeyState', async () => {
  let calls = 0;
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const ba = baseBa();
  const uu = {}; for (let i = 0; i < 700; i++) uu[i] = false; uu[118] = true; uu[119] = true;
  ba._Xo = { _Ko: { instance: { _Uu: uu, getRpKeyState: id => { calls++; return uu[id] === true; } } } };
  ba._Ic = {
    _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
    _oJ: { instance: { c2sOneKeyFusion: () => {} } },
  };
  ba._MT = { immortalsEquipSb: {
    _Mtt: { ins: { getSmeltRank: () => [] } },
    _xtt: { ins: { oneKeySmelt: () => {} } },
  } };
  ba._Ol = { _C0n: { ins: { oneKeyResolve: () => {} } } };
  globalThis._Ba = ba;
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.ok(calls <= 10, `only lit ids verified natively, got ${calls} calls`);
  const active = globalThis.KVPV_RED_DOT.activeIds();
  assert.ok(active.includes(118) && active.includes(119) && !active.includes(120), 'lit set preserved');
  api.stop();
});

test('smelt chain: dispatch hold at ACK tick defers, not drops', async () => {
  let equip = [row(101)]; const holy = [row(201)];
  const sends = { equip: [], holy: [] };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.equip.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.deepEqual(sends.equip, [[101]]);
  globalThis.__KVPV_USER_UI_UNTIL = now + 60000; // user in UI at ACK tick
  equip = [];
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().smelt.equip.pending, false, 'ACK still processed under hold');
  assert.deepEqual(sends.holy, [[201]], 'top-priority smelt does not yield to user UI');
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  advance(1500); pendingTimer.fn();
  assert.deepEqual(sends.holy, [[201]], 'no duplicate send after hold clears');
  api.stop();
});

test('ACK-chain dispatch: hold at confirm tick defers to next pending tick', async () => {
  let equip = [row(101)]; let dispatched = 0;
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 999: true }, getRpKeyState: id => id === 999 } } };
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.register(999, { name: 'test', automatic: true, handler: () => { dispatched++; } });
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  const baseline = dispatched;
  globalThis.__KVPV_USER_UI_UNTIL = now + 60000;
  equip = [];
  advance(1000); pendingTimer.fn(); // smelt ACK confirms under hold
  assert.equal(dispatched, baseline, 'no dispatch under user-UI hold');
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  advance(1000); pendingTimer.fn();
  assert.ok(dispatched > baseline, 'deferred chain dispatch fires on pending tick after hold clears');
  api.stop();
});

test('remainingWork: smelt nextAt honors early bag probe', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  const ba = baseBa();
  ba._$a._yo.ins.isInMission = true; // mission: quick smelt still sends (in-place RPC)
  const sends = [];
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const slice = () => api.remainingWork().red_dot.items.find(i => i.id === 'smelt_equip');
  assert.deepEqual(sends, [[101]], 'smelt sends in mission');
  assert.ok(slice(), 'ready smelt slice present');
  callbacks[5078]([1]); // loot: early probe in ~300ms
  const item = slice();
  assert.ok(item.nextAt - now <= 26000, `nextAt reflects pending ACK, got +${item.nextAt - now}ms`);
  api.stop();
});

test('syncBuiltInHandlers: identity memo, sentinel self-heal', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const syncs = () => api.status().timing.builtinSyncs;
  const first = syncs();
  assert.ok(first >= 1);
  advance(60000);
  globalThis.KVPV_RED_DOT.catalog();
  globalThis.KVPV_RED_DOT.catalog();
  assert.equal(syncs(), first, 'no re-register churn while dispatch identity unchanged');
  api.register(141, { name: 'overwrite', automatic: true, handler: () => {} });
  globalThis.KVPV_RED_DOT.catalog();
  assert.equal(syncs(), first + 1, 'sentinel overwrite forces self-heal re-sync');
  api.stop();
});

test('syncPluginMappings: identical catalog entries not rewritten', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis.KVPV_V8 = { report: () => ({ plugins: [
    { id: 'plug_a', name: 'Plugin A', verified: true, redIds: [1998, 1999] },
  ] }) };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  globalThis.KVPV_RED_DOT.catalog();
  const writes = api.status().timing.pluginCatalogWrites;
  assert.ok(writes >= 2, 'plugin ids written once');
  advance(5000);
  globalThis.KVPV_RED_DOT.catalog();
  advance(5000);
  globalThis.KVPV_RED_DOT.catalog();
  assert.equal(api.status().timing.pluginCatalogWrites, writes, 'no identical rewrites');
  const entry = globalThis.KVPV_RED_DOT.catalog().find(e => e.id === 1999);
  assert.equal(entry.automatic, true, 'plugin mapping preserved');
  delete globalThis.KVPV_V8;
  api.stop();
});

test('smelt ACK event schedules 50ms sweep, chain without 1s tick', async () => {
  let equip = [row(101)]; const holy = [row(201)];
  const sends = { holy: [] }; const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.equip.pending, true);
  equip = [];
  advance(200);
  callbacks[5081](); // equip ACK event
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'ACK event schedules 50ms sweep');
  advance(50); sweep.fn();
  assert.deepEqual(sends.holy, [[201]], 'holy chains on ACK sweep, not 1s pending tick');
  const timing = api.status().timing;
  assert.equal(timing.smeltAckSweeps, 1);
  assert.equal(timing.smeltAckDetectAvgMs, 50);
  api.stop();
});

test('compose ACK 5225 schedules 50ms sweep + detect metric', async () => {
  const callbacks = {}; const sends = [];
  let materialCount = 5;
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = {
    notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} },
    getCfg: name => name === 'item_compose'
      ? [[7001, 8001, 0, [1], [0], 0, [[9001, 2]]]] : [],
  };
  globalThis._v = { ins: { send: (code, args) => sends.push([code, args]) } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 48: true }, getRpKeyState: id => id === 48 } } };
  ba._Zgt = { _n6t: { ins: { ComposeReply: [0] } } };
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: {
        isBagInited: true,
        getCanFusionItems: () => [], getAnmlFusions: () => [],
        getItemCountById: () => materialCount,
        getItemsById: () => [[9001, materialCount, 4242]],
      } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [['TdKp', [7001, [4242], 1, 0]]], 'compose sent');
  assert.equal(api.status().compose.pending, true);
  materialCount = 3; // server consumed materials
  advance(200);
  callbacks[5225]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'compose ACK schedules sweep');
  advance(50); sweep.fn();
  assert.equal(api.status().compose.pending, false, 'ACK confirmed on sweep, not 1s tick');
  assert.equal(api.status().compose.confirmed, 1);
  assert.equal(api.status().timing.composeAckDetectAvgMs, 50);
  delete globalThis._v;
  api.stop();
});

test('equip compose 173 probe counts owned-material recipes, no send', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = {
    notify: { on: () => {}, off: () => {} },
    getCfg: name => name === 'item_compose' ? [
      [7001, 8001, 0, [1], [0], [], [[9001, 2]]],          // kind1: excluded
      [7101, 8101, 0, [3], [1], [[9101, 1]], [[9001, 2]]], // ready
      [7102, 8102, 0, [4], [1], [[9102, 1]], []],          // missing equip
    ] : [],
  };
  globalThis._v = { ins: { send: (code, args) => sends.push([code, args]) } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: {
        isBagInited: true,
        getCanFusionItems: () => [], getAnmlFusions: () => [],
        getItemCountById: id => ({ 9001: 5, 9101: 1 })[id] ?? 0,
        getItemsById: () => [],
      } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const probe = api.status().compose.equip173;
  assert.equal(probe.recipes, 2);
  assert.equal(probe.materialsReady, 1);
  assert.deepEqual(probe.sample, [7101]);
  assert.deepEqual(sends, [], 'probe never sends TdKp');
  delete globalThis._v;
  api.stop();
});

test('mail event 5088 claims within 50ms sweep, not 10s tick', async () => {
  const callbacks = {}; let claims = 0;
  const mail = { hasEml: false, emlDataShow: [], emlUuidData: [], getAttach: false, delEmail: false };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _dYt: {
      _rpn: { ins: mail },
      _pYt: { ins: { getAwardAll: () => { claims++; }, oneKeyDelete: () => {}, c_reqEmailCount: () => {} } },
    },
    _Ic: {
      _aQ: { ins: {
        getCanFusionItems: () => [], getAnmlFusions: () => [],
        getBagLeftNumById: () => 99,
      } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(claims, 0);
  // New mail arrives: native sets hasEml + rows, fires 5088.
  mail.hasEml = true;
  mail.emlDataShow = [['m1', 0, 0, 0, 0, 0, [[9001, 1]], 0, 0]];
  mail.emlUuidData = ['m1'];
  assert.equal(typeof callbacks[5088], 'function', 'mail listener installed');
  callbacks[5088]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'mail event schedules sweep');
  advance(50); sweep.fn();
  assert.equal(claims, 1, 'claimed on event sweep');
  assert.equal(api.status().timing.mailEvents, 1);
  api.stop();
});

test('pending sweep cost telemetry counts sweeps + slow frame budget', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(1000); pendingTimer.fn();
  advance(1000); pendingTimer.fn();
  const timing = api.status().timing;
  assert.ok(timing.pendingSweeps >= 2, 'sweeps counted: ' + timing.pendingSweeps);
  assert.equal(typeof timing.pendingSweepAvgMs, 'number');
  assert.equal(typeof timing.maxPendingSweepMs, 'number');
  assert.equal(typeof timing.slowPendingSweeps, 'number');
  assert.ok(timing.maxPendingSweepMs >= timing.lastPendingSweepMs || timing.pendingSweeps > 2);
  api.stop();
});

test('per-step cost names slowest pending step', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(1000); pendingTimer.fn();
  const timing = api.status().timing;
  assert.equal(typeof timing.slowestStepName, 'string');
  assert.ok(timing.slowestStepName.length > 0);
  assert.equal(typeof timing.slowestStepMs, 'number');
  assert.equal(typeof timing.slowSteps, 'number');
  api.stop();
});

test('blocked smelt remainingWork nextAt honors retry cap -> next logic day', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  const dispatchTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 10000).at(-1);
  const step = ms => { advance(ms); pendingTimer.fn(); dispatchTimer?.fn(); };
  const smeltItem = () => api.remainingWork().red_dot.items.find(i => i.id === 'smelt_equip');
  assert.equal(sends.length, 1);
  for (let cycle = 0; cycle < 3; cycle++) {
    step(26000); // ACK timeout -> blocked
    const item = smeltItem();
    assert.equal(item.state, 'deferred', 'cycle ' + cycle + ' blocked deferred');
    assert.ok(item.nextAt > now, 'cycle ' + cycle + ' nextAt in future: ' + (item.nextAt - now));
    if (cycle < 2) {
      assert.ok(item.nextAt - now <= 600000, 'retry within TTL window');
      step(601000); // expireBlocked retry + probe resend
      assert.equal(sends.length, cycle + 2, 'resent after backoff cycle ' + cycle);
    } else {
      // Retry cap spent: nextAt must be next logic day, not past TTL.
      assert.ok(item.nextAt - now > 3600000, 'capped block nextAt next day, got +' + (item.nextAt - now));
    }
  }
  api.stop();
});

test('compose remainingWork slice: pending actionable, backoff deferred', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = {
    notify: { on: () => {}, off: () => {} },
    getCfg: name => name === 'item_compose'
      ? [[7001, 8001, 0, [1], [0], 0, [[9001, 2]]]] : [],
  };
  globalThis._v = { ins: { send: (code, args) => sends.push([code, args]) } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 48: true }, getRpKeyState: id => id === 48 } } };
  ba._Zgt = { _n6t: { ins: { ComposeReply: [0] } } };
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: {
        isBagInited: true,
        getCanFusionItems: () => [], getAnmlFusions: () => [],
        getItemCountById: () => 5,
        getItemsById: () => [[9001, 5, 4242]],
      } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(sends.length, 1);
  const slice = () => api.remainingWork().red_dot.items.find(i => i.id === 'compose_48_49');
  let item = slice();
  assert.equal(item.state, 'actionable');
  assert.equal(item.reason, 'waiting_compose_ack');
  assert.equal(item.nextAt - now, 18000);
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(19000); pendingTimer.fn(); // ACK timeout -> 15min backoff
  item = slice();
  assert.equal(item.state, 'deferred');
  assert.equal(item.reason, 'compose_ack_timeout_backoff');
  assert.ok(item.nextAt - now > 14 * 60000 && item.nextAt - now <= 15 * 60000);
  delete globalThis._v;
  api.stop();
});

test('coBao event 5601 places fragment within 50ms sweep', async () => {
  const callbacks = {}; const placed = [];
  const model = {
    __gn: false, shenqi: [],
    frgmtsDic: new Map(), epFrgmtsDic: new Map(),
  };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} },
    getWindowCfgByFcId: () => [92] };
  globalThis._ft = { _WNn: { ins: { getCfgById: () => [0, 0, [7001]] } } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 159: true }, getRpKeyState: id => id === 159 } } };
  globalThis._Ba = { ...ba,
    _kAt: {
      _LAt: { inst: model },
      _IMi: { inst: { getShQiInfo: () => {}, epFragment: ids => placed.push([...ids]) } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(placed, [], 'no fragment yet');
  // Native info reply: fragment owned, RP159 lit, event 5601.
  advance(1000); // past 900ms request cooldown from syncInfo
  model.__gn = true;
  model.frgmtsDic.set(7001, 1);
  assert.equal(typeof callbacks[5601], 'function', 'coBao listener installed');
  callbacks[5601]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'coBao event schedules sweep');
  advance(50); sweep.fn();
  assert.deepEqual(placed, [[7001]], 'fragment placed on event sweep');
  assert.equal(api.status().timing.coBaoEvents, 1);
  delete globalThis._ft;
  api.stop();
});

test('coBao remainingWork slice: pending actionable, blocked deferred', async () => {
  const callbacks = {}; const placed = [];
  const model = { __gn: true, shenqi: [], frgmtsDic: new Map([[7001, 1]]), epFrgmtsDic: new Map() };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} },
    getWindowCfgByFcId: () => [92] };
  globalThis._ft = { _WNn: { ins: { getCfgById: () => [0, 0, [7001]] } } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 159: true }, getRpKeyState: id => id === 159 } } };
  globalThis._Ba = { ...ba,
    _kAt: {
      _LAt: { inst: model },
      _IMi: { inst: { getShQiInfo: () => {}, epFragment: ids => placed.push([...ids]) } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(placed, [[7001]], 'dispatch places fragment');
  const slice = () => api.remainingWork().red_dot.items.find(i => i.id === 'cobao_46_159');
  let item = slice();
  assert.equal(item.state, 'actionable');
  assert.equal(item.reason, 'waiting_cobao_putFragment_ack');
  assert.equal(item.nextAt - now, 30000);
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(31000); pendingTimer.fn(); // ACK timeout -> blocked
  item = slice();
  assert.equal(item.state, 'deferred');
  assert.equal(item.reason, 'cobao_blocked_no_retry');
  assert.ok(item.nextAt > now, 'blocked nextAt future');
  delete globalThis._ft;
  api.stop();
});

test('catch-all pending slice names non-sliced ACK systems', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const ba = baseBa();
  ba._rJ._O$.ins.copper = 100000;
  ba._Xo = { _Ko: { instance: { _Uu: { 20: true }, getRpKeyState: id => id === 20 } } };
  globalThis._Ba = { ...ba,
    _wAt: {
      _bAt: { inst: {
        _KIn: ['line0'], _ref: [[[1, 2]]], _n$n: [100],
        ckOpById: () => true, ckIsFitCd: () => true, ckCanTrByLv: () => true,
        ckCanTrById: () => true, getInfoById: () => 1, getNwLvById: () => 1,
      } },
      _XEn: { inst: { rfSoul: i => sends.push(i) } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [0], 'tienThe sent');
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'red_pending_other');
  assert.ok(item, 'catch-all slice present');
  assert.equal(item.state, 'actionable');
  assert.match(item.reason, /tienThe/);
  assert.equal(item.nextAt - now, 30000);
  api.stop();
});

test('blocked catch-all slice names parked systems with retry nextAt', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const ba = baseBa();
  ba._rJ._O$.ins.copper = 100000;
  ba._Xo = { _Ko: { instance: { _Uu: { 20: true }, getRpKeyState: id => id === 20 } } };
  globalThis._Ba = { ...ba,
    _wAt: {
      _bAt: { inst: {
        _KIn: ['line0'], _ref: [[[1, 2]]], _n$n: [100],
        ckOpById: () => true, ckIsFitCd: () => true, ckCanTrByLv: () => true,
        ckCanTrById: () => true, getInfoById: () => 1, getNwLvById: () => 1,
      } },
      _XEn: { inst: { rfSoul: i => sends.push(i) } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [0]);
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(26000); pendingTimer.fn(); // tienThe ACK timeout -> blocked
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'red_blocked_other');
  assert.ok(item, 'blocked catch-all present');
  assert.equal(item.state, 'deferred');
  assert.match(item.reason, /tienThe/);
  assert.ok(item.nextAt > now, 'retry nextAt future');
  api.stop();
});

test('adventure mini ACK 5475 schedules 50ms sweep + metric', async () => {
  const callbacks = {}; const plays = [];
  const mini = {
    _myi: [55, 0, 0, 0, 0, [0]], _yTt: 2,
    sp_0: { mouseEnabled: true },
    _GAn: () => plays.push(1),
    close: () => {},
  };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} }, svrTime: 0 };
  globalThis._j = { ins: {
    isOpened: id => id === 247,
    getPanelById: () => mini,
    getDialogById: () => mini,
    open: () => {}, close: () => {},
  } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 141: true }, getRpKeyState: id => id === 141 } } };
  globalThis._Ba = { ...ba,
    _Ab: {
      _mat: { inst: { evtLst: [[55, 0, 0, 0, 0, 0, 0, 0]], yL: 20 } },
      _VIt: { inst: { getAdreAward: () => {}, chg: () => {} } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(plays, [1], 'mini played, pending mini');
  assert.equal(typeof callbacks[5475], 'function', 'adventure listener installed');
  callbacks[5475]([[55]]);
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'mini ACK schedules sweep');
  advance(600); sweep.fn(); // past adventure 500ms throttle
  assert.equal(api.status().timing.adventureEvents, 1);
  delete globalThis._j;
  api.stop();
});

test('stop() clears armed sweep timer and listeners', async () => {
  const callbacks = {}; const offs = []; const cleared = [];
  const mail = { hasEml: false, emlDataShow: [], emlUuidData: [], getAttach: false, delEmail: false };
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: {
    on: (id, owner, fn) => { callbacks[id] = fn; },
    off: id => { offs.push(id); },
  } };
  globalThis._Ba = { ...baseBa(),
    _dYt: {
      _rpn: { ins: mail },
      _pYt: { ins: { getAwardAll: () => {}, oneKeyDelete: () => {}, c_reqEmailCount: () => {} } },
    },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [], getBagLeftNumById: () => 99 } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  callbacks[5088](); // arms 50ms sweep
  const sweepIdx = [...started, ...timers].findIndex(t => t.timeout && t.ms === 50);
  assert.ok(sweepIdx >= 0, 'sweep armed');
  const prevClear = globalThis.clearTimeout;
  globalThis.clearTimeout = id => { cleared.push(id); };
  try { api.stop(); } finally { globalThis.clearTimeout = prevClear; }
  assert.ok(cleared.length >= 1, 'sweep timer cleared on stop');
  for (const id of [5078, 5074, 5088, 5601]) assert.ok(offs.includes(id), 'listener off ' + id);
});

test('xianfu ACK 5410 schedules 50ms sweep + metric', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  const ba = baseBa();
  ba._Xo = { _Ko: { instance: { _Uu: { 78: true }, getRpKeyState: id => id === 78 } } };
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5410], 'function', 'xianfu listener installed');
  callbacks[5410]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, 'xianfu ACK schedules sweep');
  advance(50); sweep.fn();
  assert.equal(api.status().timing.xianfuEvents, 1);
  api.stop();
});

test('dispatch tick avg metric exposed', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const timing = api.status().timing;
  assert.ok(timing.tickRuns >= 1);
  assert.equal(typeof timing.tickAvgMs, 'number');
  assert.ok(timing.tickAvgMs >= 0 && timing.tickAvgMs <= timing.maxTickDurationMs);
  api.stop();
});

test('inspect + stage avg metrics exposed', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const stageTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000)[0];
  stageTimer.fn();
  const timing = api.status().timing;
  assert.equal(typeof timing.inspectAvgMs, 'number');
  assert.equal(typeof timing.stageAvgMs, 'number');
  assert.ok(timing.stageRuns >= 1);
  api.stop();
});

test('remainingWork cost metric', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  api.remainingWork(); api.remainingWork();
  const timing = api.status().timing;
  assert.ok(timing.rwCalls >= 2);
  assert.equal(typeof timing.rwAvgMs, 'number');
  assert.ok(timing.rwMaxMs >= timing.rwAvgMs);
  api.stop();
});

test('catalog cost metric', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  globalThis.KVPV_RED_DOT.catalog();
  const timing = api.status().timing;
  assert.ok(timing.catalogCalls >= 1);
  assert.equal(typeof timing.catalogAvgMs, 'number');
  api.stop();
});

test('bag new-item 5079 probes smelt early', async () => {
  const callbacks = {}; const sends = [];
  let equip = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, []);
  equip = [row(777)];
  assert.equal(typeof callbacks[5079], 'function', '5079 listener installed');
  callbacks[5079]([[row(777)]]);
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(2200); pendingTimer.fn();
  assert.deepEqual(sends, [[777]], 'probe after 5079, not 30s scan');
  assert.equal(api.status().timing.bagNewEvents, 1);
  api.stop();
});

test('fusion info 5080 schedules ACK sweep', async () => {
  const callbacks = {}; const sends = { equip: [], holy: [] };
  let equip = [row(101)], holy = [row(201)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.equip.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends.equip, [[101]]);
  equip = [];
  assert.equal(typeof callbacks[5080], 'function', '5080 listener installed');
  callbacks[5080]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep, '5080 schedules sweep');
  advance(50); sweep.fn();
  assert.deepEqual(sends.holy, [[201]], 'holy chains on 5080 sweep');
  assert.equal(api.status().timing.fusionInfoEvents, 1);
  api.stop();
});

test('wear refresh 5082 probes smelt', async () => {
  const callbacks = {}; const sends = [];
  let equip = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  equip = [row(888)];
  assert.equal(typeof callbacks[5082], 'function');
  callbacks[5082]();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(1200); pendingTimer.fn();
  assert.deepEqual(sends, [[888]]);
  assert.equal(api.status().timing.wearEvents, 1);
  api.stop();
});

test('holy wear 5056 probes holy smelt', async () => {
  const callbacks = {}; const sends = [];
  let holy = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  holy = [row(999)];
  assert.equal(typeof callbacks[5056], 'function');
  callbacks[5056]();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(2200); pendingTimer.fn();
  assert.deepEqual(sends, [[999]]);
  assert.equal(api.status().timing.holyWearEvents, 1);
  api.stop();
});

test('bag change coalesce metrics', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  callbacks[5078]([1]); callbacks[5078]([1]); callbacks[5078]([0]);
  const timing = api.status().timing;
  assert.equal(timing.bagChangeEvents, 2, 'type0 ignored');
  assert.equal(timing.bagProbeCoalesced, 1);
  api.stop();
});

test('equip loot burst does not defer armed smelt probe', async () => {
  const callbacks = {}; const sends = [];
  let equip = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  equip = [row(555)];
  callbacks[5078]([1]);
  advance(900); callbacks[5078]([1]); // burst: old code pushed due +900ms
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(200); pendingTimer.fn(); // 1.1s after first loot
  assert.deepEqual(sends, [[555]], 'probe fires at first due, not deferred');
  api.stop();
});

test('smelt probe delay metric', async () => {
  const callbacks = {}; const sends = [];
  let equip = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  equip = [row(444)];
  callbacks[5078]([1]);
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(1100); pendingTimer.fn();
  assert.deepEqual(sends, [[444]]);
  const timing = api.status().timing;
  assert.equal(timing.smeltProbeRuns, 1);
  assert.equal(timing.smeltProbeDelayAvgMs, 1100);
  assert.equal(timing.smeltProbeDelayMaxMs, 1100);
  api.stop();
});

test('holy info 5764 schedules ACK sweep', async () => {
  const callbacks = {}; const sends = { holy: [], pet: [] };
  let holy = [row(201)], pet = [row(301)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => pet } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: arg => sends.pet.push(arg) } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends.holy, [[201]]);
  holy = [];
  assert.equal(typeof callbacks[5764], 'function');
  callbacks[5764]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.deepEqual(sends.pet, [[[301]]], 'pet chains on 5764 sweep');
  assert.equal(api.status().timing.holyInfoEvents, 1);
  api.stop();
});

test('equip info 6295/6296 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[6295], 'function');
  assert.equal(typeof callbacks[6296], 'function');
  callbacks[6295]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.equipInfoEvents, 1);
  api.stop();
});

test('task award 5084 schedules sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5084], 'function');
  callbacks[5084]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.taskAwardEvents, 1);
  api.stop();
});

test('task single 5085/5086 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5085], 'function');
  assert.equal(typeof callbacks[5086], 'function');
  callbacks[5086](['t1']);
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.taskSingleEvents, 1);
  api.stop();
});

test('mail state 5087 schedules mail sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5087], 'function');
  callbacks[5087]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.mailStateEvents, 1);
  api.stop();
});

test('magic info 5090/5091 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5090], 'function');
  assert.equal(typeof callbacks[5091], 'function');
  callbacks[5091]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.magicInfoEvents, 1);
  api.stop();
});

test('magic action 5420 schedules sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5420], 'function');
  callbacks[5420]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.magicActEvents, 1);
  api.stop();
});

test('ack listener count exposed', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.ok(api.status().timing.ackListeners >= 20);
  api.stop();
});

test('ride info 5202/5204 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5202], 'function');
  assert.equal(typeof callbacks[5204], 'function');
  callbacks[5204](0);
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.rideInfoEvents, 1);
  api.stop();
});

test('sweep coalesced metric counts burst', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  callbacks[5084](); callbacks[5085](['a']); callbacks[5091]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.sweepCoalesced, 2);
  api.stop();
});

test('adventure info 5473/5474 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5473], 'function');
  assert.equal(typeof callbacks[5474], 'function');
  callbacks[5474]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.adventureInfoEvents, 1);
  api.stop();
});

test('event dues exposed in timing', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(api.status().timing.eventDues, { mail: false, coBao: false, chainDispatch: false });
  api.stop();
});

test('xianfu info 5412/5413 schedule sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5412], 'function');
  assert.equal(typeof callbacks[5413], 'function');
  callbacks[5412]([1]);
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.xianfuInfoEvents, 1);
  api.stop();
});

test('plannerJobs feeds planJobs shape', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(now);
  const smelt = jobs.find(j => j.key === 'reddot:smelt_equip');
  assert.ok(smelt, 'smelt job present');
  assert.equal(smelt.rank, 1);
  assert.ok(smelt.releaseMs >= now);
  assert.ok(smelt.deadlineMs > smelt.releaseMs);
  assert.ok(smelt.durationMs > 0 && smelt.value > 0);
  api.stop();
});

test('plannerJobs duration learns from ACK detect', async () => {
  const callbacks = {}; const sends = [];
  let equip = [row(101)], holy = [row(201)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [[101]]);
  const before = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_holy');
  assert.equal(before.durationMs, 30000, 'prior before samples');
  equip = []; advance(1000); callbacks[5081]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  advance(50); sweep.fn();
  const after = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_holy');
  assert.ok(after.durationMs < 30000, 'learned duration shrinks: ' + after.durationMs);
  assert.ok(after.durationMs >= 5000);
  api.stop();
});

test('planner summary one line + waitMs', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const summary = api.plannerSummary(now);
  assert.match(summary, /^rd j=\d+ b=[01] r=\d+ hd=\d+ ml=\d+ cb=\d+ pn=\d+ bk=\d+ av=\d+ cl=\d+ xf=\d+ ch=\d+ cd=\d+ sw=\d+ bg=\d+ li=\d+ pd=\S+ ug=\d+ fs=\d+ a=\d+ d=\d+ nx=\S+ du=\S+ ak=\S+$/);
  assert.ok(summary.length <= 120);
  for (const j of api.plannerJobs(now)) assert.ok(Number.isFinite(j.waitMs) && j.waitMs >= 0);
  api.stop();
});

test('resolve reply 5226 schedules sweep', async () => {
  const callbacks = {};
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(typeof callbacks[5226], 'function');
  callbacks[5226]();
  const sweep = [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1);
  assert.ok(sweep);
  advance(50); sweep.fn();
  assert.equal(api.status().timing.resolveReplyEvents, 1);
  assert.equal(typeof callbacks[5095], 'function');
  callbacks[5095]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.petRefineEvents, 1);
  assert.equal(typeof callbacks[5099], 'function');
  callbacks[5099]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.awardLvEvents, 1);
  assert.equal(typeof callbacks[5104], 'function');
  callbacks[5104]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cpAwardEvents, 1);
  assert.equal(typeof callbacks[5105], 'function');
  callbacks[5105]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.helpInfoEvents, 1);
  assert.equal(typeof callbacks[5107], 'function');
  callbacks[5107]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.inspEvents, 1);
  assert.equal(typeof callbacks[5108], 'function');
  callbacks[5108]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.inspStateEvents, 1);
  assert.equal(typeof callbacks[5109], 'function');
  callbacks[5109]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.autoInspEvents, 1);
  assert.equal(typeof callbacks[5110], 'function');
  callbacks[5110]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cpTimesEvents, 1);
  assert.equal(typeof callbacks[5111], 'function');
  callbacks[5111]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cpUpdEvents, 1);
  assert.equal(typeof callbacks[5112], 'function');
  callbacks[5112]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.broadEndEvents, 1);
  assert.equal(typeof callbacks[5113], 'function');
  callbacks[5113]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.broadWareEvents, 1);
  assert.equal(typeof callbacks[5114], 'function');
  callbacks[5114]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.broadIncomeEvents, 1);
  assert.equal(typeof callbacks[5115], 'function');
  callbacks[5115]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.broadStarEvents, 1);
  assert.equal(typeof callbacks[5116], 'function');
  callbacks[5116]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.updRecordEvents, 1);
  assert.equal(typeof callbacks[5117], 'function');
  callbacks[5117]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.joinAwardEvents, 1);
  assert.equal(typeof callbacks[5119], 'function');
  callbacks[5119]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.ranksEvents, 1);
  assert.equal(typeof callbacks[5118], 'function');
  callbacks[5118]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.synTimeEvents, 1);
  assert.equal(typeof callbacks[5120], 'function');
  callbacks[5120]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bsTimesEvents, 1);
  assert.equal(typeof callbacks[5121], 'function');
  callbacks[5121]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bsPromptEvents, 1);
  assert.equal(typeof callbacks[5122], 'function');
  callbacks[5122]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bsDeathEvents, 1);
  assert.equal(typeof callbacks[5123], 'function');
  callbacks[5123]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cpSceneEvents, 1);
  assert.equal(typeof callbacks[5124], 'function');
  callbacks[5124]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.sceneOpEvents, 1);
  assert.equal(typeof callbacks[5125], 'function');
  callbacks[5125]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.preActEvents, 1);
  assert.equal(typeof callbacks[5126], 'function');
  callbacks[5126]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.impActEvents, 1);
  assert.equal(typeof callbacks[5127], 'function');
  callbacks[5127]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.namActEvents, 1);
  assert.equal(typeof callbacks[5128], 'function');
  callbacks[5128]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.namedInfoEvents, 1);
  assert.equal(typeof callbacks[5129], 'function');
  callbacks[5129]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dtInitEvents, 1);
  assert.equal(typeof callbacks[5130], 'function');
  callbacks[5130]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dtUpdEvents, 1);
  assert.equal(typeof callbacks[5131], 'function');
  callbacks[5131]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.soulReplyEvents, 1);
  assert.equal(typeof callbacks[5132], 'function');
  callbacks[5132]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.signInfoEvents, 1);
  assert.equal(typeof callbacks[5133], 'function');
  callbacks[5133]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.signResultEvents, 1);
  assert.equal(typeof callbacks[5134], 'function');
  callbacks[5134]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bsDicEvents, 1);
  assert.equal(typeof callbacks[5135], 'function');
  callbacks[5135]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bsDic2Events, 1);
  assert.equal(typeof callbacks[5136], 'function');
  callbacks[5136]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.actOpenEvents, 1);
  assert.equal(typeof callbacks[5137], 'function');
  callbacks[5137]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.actOpenReplyEvents, 1);
  assert.equal(typeof callbacks[5138], 'function');
  callbacks[5138]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.actOpen2Events, 1);
  assert.equal(typeof callbacks[5139], 'function');
  callbacks[5139]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.fcStateEvents, 1);
  assert.equal(typeof callbacks[5140], 'function');
  callbacks[5140]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.seveDayEvents, 1);
  assert.equal(typeof callbacks[5143], 'function');
  callbacks[5143]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.curLvEvents, 1);
  assert.equal(typeof callbacks[5144], 'function');
  callbacks[5144]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideEvents, 1);
  assert.equal(typeof callbacks[5146], 'function');
  callbacks[5146]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.curLv2Events, 1);
  assert.equal(typeof callbacks[5147], 'function');
  callbacks[5147]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guide2Events, 1);
  assert.equal(typeof callbacks[5148], 'function');
  callbacks[5148]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cardPickEvents, 1);
  assert.equal(typeof callbacks[5149], 'function');
  callbacks[5149]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cardPickCfgEvents, 1);
  assert.equal(typeof callbacks[5150], 'function');
  callbacks[5150]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.pickMoveEvents, 1);
  assert.equal(typeof callbacks[5151], 'function');
  callbacks[5151]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.pickMove2Events, 1);
  assert.equal(typeof callbacks[5153], 'function');
  callbacks[5153]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.curLv3Events, 1);
  assert.equal(typeof callbacks[5154], 'function');
  callbacks[5154]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideListEvents, 1);
  assert.equal(typeof callbacks[5155], 'function');
  callbacks[5155]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.curGuideEvents, 1);
  assert.equal(typeof callbacks[5156], 'function');
  callbacks[5156]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.forceFurnitureEvents, 1);
  assert.equal(typeof callbacks[5157], 'function');
  callbacks[5157]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.clockTmEvents, 1);
  assert.equal(typeof callbacks[5158], 'function');
  callbacks[5158]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.speedRateEvents, 1);
  assert.equal(typeof callbacks[5159], 'function');
  callbacks[5159]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dUpValEvents, 1);
  assert.equal(typeof callbacks[5160], 'function');
  callbacks[5160]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.xO1Events, 1);
  assert.equal(typeof callbacks[5161], 'function');
  callbacks[5161]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.xO2Events, 1);
  assert.equal(typeof callbacks[5162], 'function');
  callbacks[5162]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.xO3Events, 1);
  assert.equal(typeof callbacks[5163], 'function');
  callbacks[5163]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.xO4Events, 1);
  assert.equal(typeof callbacks[5164], 'function');
  callbacks[5164]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.updUnitEvents, 1);
  assert.equal(typeof callbacks[5165], 'function');
  callbacks[5165]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.updRichEvents, 1);
  assert.equal(typeof callbacks[5166], 'function');
  callbacks[5166]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideInfoEvents, 1);
  assert.equal(typeof callbacks[5167], 'function');
  callbacks[5167]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideInfo2Events, 1);
  assert.equal(typeof callbacks[5168], 'function');
  callbacks[5168]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideInfo3Events, 1);
  assert.equal(typeof callbacks[5171], 'function');
  callbacks[5171]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.checkRpEvents, 1);
  assert.equal(typeof callbacks[5172], 'function');
  callbacks[5172]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.checkRp2Events, 1);
  assert.equal(typeof callbacks[5173], 'function');
  callbacks[5173]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.giftPointEvents, 1);
  assert.equal(typeof callbacks[5174], 'function');
  callbacks[5174]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5174Events, 1);
  assert.equal(typeof callbacks[5175], 'function');
  callbacks[5175]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.smallGameEvents, 1);
  assert.equal(typeof callbacks[5176], 'function');
  callbacks[5176]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guideEvtEvents, 1);
  assert.equal(typeof callbacks[5177], 'function');
  callbacks[5177]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.chanKhiEvents, 1);
  assert.equal(typeof callbacks[5178], 'function');
  callbacks[5178]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5178Events, 1);
  assert.equal(typeof callbacks[5179], 'function');
  callbacks[5179]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.rp5179Events, 1);
  assert.equal(typeof callbacks[5180], 'function');
  callbacks[5180]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.maxFiEvents, 1);
  assert.equal(typeof callbacks[5181], 'function');
  callbacks[5181]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.goldNEvents, 1);
  assert.equal(typeof callbacks[5182], 'function');
  callbacks[5182]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.moneyEvents, 1);
  assert.equal(typeof callbacks[5183], 'function');
  callbacks[5183]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.catchEvtEvents, 1);
  assert.equal(typeof callbacks[5184], 'function');
  callbacks[5184]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.customizeEvents, 1);
  assert.equal(typeof callbacks[5185], 'function');
  callbacks[5185]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.nguyenBaoEvents, 1);
  assert.equal(typeof callbacks[5186], 'function');
  callbacks[5186]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.customize2Events, 1);
  assert.equal(typeof callbacks[5187], 'function');
  callbacks[5187]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.customize3Events, 1);
  assert.equal(typeof callbacks[5189], 'function');
  callbacks[5189]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5189Events, 1);
  assert.equal(typeof callbacks[5190], 'function');
  callbacks[5190]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.smallGame2Events, 1);
  assert.equal(typeof callbacks[5191], 'function');
  callbacks[5191]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.guide2EvtEvents, 1);
  assert.equal(typeof callbacks[5192], 'function');
  callbacks[5192]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.chanKhi2Events, 1);
  assert.equal(typeof callbacks[5194], 'function');
  callbacks[5194]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.mainRpEvents, 1);
  assert.equal(typeof callbacks[5195], 'function');
  callbacks[5195]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.oneKeyEvents, 1);
  assert.equal(typeof callbacks[5196], 'function');
  callbacks[5196]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.oneKey2Events, 1);
  assert.equal(typeof callbacks[5197], 'function');
  callbacks[5197]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.oneKey3Events, 1);
  assert.equal(typeof callbacks[5198], 'function');
  callbacks[5198]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5198Events, 1);
  assert.equal(typeof callbacks[5199], 'function');
  callbacks[5199]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.equip5199Events, 1);
  assert.equal(typeof callbacks[5200], 'function');
  callbacks[5200]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.thayTheEvents, 1);
  assert.equal(typeof callbacks[5201], 'function');
  callbacks[5201]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.searchSelectEvents, 1);
  assert.equal(typeof callbacks[5206], 'function');
  callbacks[5206]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5206Events, 1);
  assert.equal(typeof callbacks[5207], 'function');
  callbacks[5207]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5207Events, 1);
  assert.equal(typeof callbacks[5208], 'function');
  callbacks[5208]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.checkRp5208Events, 1);
  assert.equal(typeof callbacks[5209], 'function');
  callbacks[5209]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.bornLevEvents, 1);
  assert.equal(typeof callbacks[5211], 'function');
  callbacks[5211]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.checkRp5211Events, 1);
  assert.equal(typeof callbacks[5212], 'function');
  callbacks[5212]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.skill5212Events, 1);
  assert.equal(typeof callbacks[5213], 'function');
  callbacks[5213]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.skill5213Events, 1);
  assert.equal(typeof callbacks[5214], 'function');
  callbacks[5214]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5214Events, 1);
  assert.equal(typeof callbacks[5215], 'function');
  callbacks[5215]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dotDis5215Events, 1);
  assert.equal(typeof callbacks[5216], 'function');
  callbacks[5216]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dotDis5216Events, 1);
  assert.equal(typeof callbacks[5217], 'function');
  callbacks[5217]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5217Events, 1);
  assert.equal(typeof callbacks[5218], 'function');
  callbacks[5218]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5218Events, 1);
  assert.equal(typeof callbacks[5219], 'function');
  callbacks[5219]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.upLevaeRpEvents, 1);
  assert.equal(typeof callbacks[5220], 'function');
  callbacks[5220]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dotDis5220Events, 1);
  assert.equal(typeof callbacks[5221], 'function');
  callbacks[5221]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.cuongHoa5221Events, 1);
  assert.equal(typeof callbacks[5222], 'function');
  callbacks[5222]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.dotDis5222Events, 1);
  assert.equal(typeof callbacks[5223], 'function');
  callbacks[5223]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5223Events, 1);
  assert.equal(typeof callbacks[5224], 'function');
  callbacks[5224]();
  advance(50); [...started, ...timers].filter(t => t.timeout && t.ms === 50).at(-1).fn();
  assert.equal(api.status().timing.evt5224Events, 1);
  api.stop();
});

test('plannerJobs slackMs consistent', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(now);
  assert.ok(jobs.length > 0);
  for (const j of jobs) assert.equal(j.slackMs, j.deadlineMs - Math.max(now, j.releaseMs) - j.durationMs);
  api.stop();
});

test('plannerJobs valuePerMin consistent', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(now);
  assert.ok(jobs.length > 0);
  for (const j of jobs) assert.equal(j.valuePerMin, Math.round(j.value / (j.durationMs / 60000) * 100) / 100);
  api.stop();
});

test('plannerJobs feasible flag', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(now);
  assert.ok(jobs.length > 0);
  for (const j of jobs) assert.equal(j.feasible, j.slackMs >= 0);
  api.stop();
});

test('scenario: plannerJobs NaN now + travelMs 0', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(NaN);
  assert.ok(jobs.length > 0);
  for (const j of jobs) {
    assert.ok(Number.isFinite(j.releaseMs) && Number.isFinite(j.slackMs));
    assert.equal(j.travelMs, 0);
    assert.equal(j.inPlace, true);
  }
  api.stop();
});

test('scenario: plannerJobs keys unique', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const jobs = api.plannerJobs(now);
  assert.equal(new Set(jobs.map(j => j.key)).size, jobs.length);
  api.stop();
});

test('scenario: bag <=5 free smelt planner rank 1', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [],
        getBagLeftNumById: type => (type === 1 ? 3 : 99) } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const smelt = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip');
  assert.ok(smelt);
  assert.equal(smelt.rank, 1);
  assert.equal(smelt.deadlineMs - smelt.releaseMs, 60000);
  api.stop();
});

test('scenario: holy bag <=5 free smelt planner rank 1', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [],
        getBagLeftNumById: type => (type === 8 ? 2 : 99) } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const smelt = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip');
  assert.ok(smelt);
  assert.equal(smelt.rank, 1);
  api.stop();
});

test('scenario: negative bag free is not near-full', async () => {
  let equip = [row(101)];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [],
        getBagLeftNumById: () => -1 } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const smelt = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip');
  assert.ok(smelt);
  assert.equal(smelt.rank, 1);
  api.stop();
});

test('scenario: bag near full but guard holds all valuable', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: () => [] };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [],
        getBagLeftNumById: type => (type === 1 ? 3 : 99) } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(sends.length, 0);
  const job = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip');
  assert.ok(job, 'guard-held smelt visible to planner');
  assert.equal(job.state, 'deferred');
  assert.equal(job.rank, 1);
  assert.equal(job.reason, 'smelt_guard_held_all');
  assert.equal(job.value, 1);
  api.stop();
});

test('scenario: guard-held over 10min escalates reason', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: () => [] };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [],
        getBagLeftNumById: type => (type === 1 ? 3 : 99) } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  advance(601000);
  const job = api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip');
  assert.ok(job);
  assert.equal(job.reason, 'smelt_guard_held_long');
  assert.equal(job.value, 1);
  assert.ok(api.status().smelt.equip.guardHeldMs >= 601000);
  api.stop();
});

test('scenario: mixed batch valuable held, cheap sent only', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] === 102) };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101), row(102)], getAnmlFusions: () => [],
        getBagLeftNumById: type => (type === 1 ? 3 : 99) } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [[102]]);
  assert.equal(api.status().smelt.equip.heldItems, 1);
  assert.ok(api.remainingWork().red_dot.items.some(i => i.reason === 'smelt_items_ready_1_held_1' || i.reason === 'waiting_smelt_ack'));
  api.stop();
});

test('scenario: ready reason shows held count when unsafe context', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] === 102) };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const ba = baseBa();
  globalThis.__KVPV_USER_UI_UNTIL = now + 60000;
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101), row(102)], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'smelt_equip');
  assert.ok(item);
  assert.equal(item.reason, 'waiting_smelt_ack', 'top-priority: sent despite user UI, held stays');
  assert.equal(api.plannerJobs(now).find(j => j.key === 'reddot:smelt_equip').heldItems, 1);
  delete globalThis.__KVPV_USER_UI_UNTIL;
  api.stop();
});

test('scenario: late ACK after blocked clears and counts', async () => {
  let equip = [row(101)];
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  const dispatchTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 10000).at(-1);
  assert.deepEqual(sends, [[101]]);
  advance(26000); pendingTimer.fn(); dispatchTimer?.fn();
  assert.equal(api.status().smelt.equip.blocked, true);
  equip = [row(102)];
  advance(30000); pendingTimer.fn(); dispatchTimer?.fn();
  assert.equal(api.status().timing.smeltBlockedCleared, 1);
  assert.deepEqual(sends.at(-1), [102]);
  api.stop();
});

test('scenario: red reappears right after ACK re-probes same type', async () => {
  let equip = [row(101)];
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  assert.deepEqual(sends, [[101]]);
  equip = [row(102)];
  advance(3000); pendingTimer.fn();
  assert.deepEqual(sends, [[101], [102]]);
  assert.ok(api.status().timing.smeltChains >= 1);
  api.stop();
});

test('scenario: chain blocked by cooldown probes at cooldown end', async () => {
  let equip = [row(101)];
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  assert.deepEqual(sends, [[101]]);
  equip = [row(102)];
  advance(1000); pendingTimer.fn(); // ACK + chain, cooldown blocks
  assert.deepEqual(sends, [[101]]);
  assert.equal(api.status().timing.smeltCooldownProbes, 1);
  advance(2000); pendingTimer.fn(); // probe due at cooldown end
  assert.deepEqual(sends, [[101], [102]]);
  api.stop();
});

test('urgent: quick smelt sends during farm/mission + lease hold, guard kept', async () => {
  // Abigail live 2026-12-23: dung luyen nhanh chua duoc. Root cause:
  // runSmelt gated on svipContext (common scene, no owner, not mission)
  // and probes gated on dispatchHoldReason (event/lease holds), so
  // while farming/bossing -- when the bag fills -- smelt never sent.
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] !== 999) };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis.KVPV = { core: { scene: { status: () => ({ owner: 'farm' }) } } };
  globalThis.KVPV_BOT_MANAGER = { canRun: () => ({ ok: false, reason: 'lease_scene_busy' }), acquire: () => ({ ok: false }) };
  globalThis._Ba = { ...baseBa(),
    _$a: { SceneUtil: { isCommonScene: false, curScene: 2616 }, _yo: { ins: { isInMission: true } } },
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101), row(999)], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [[101]], 'in-place RPC sends during mission/lease hold; guard-held 999 stays');
  api.stop();
  delete globalThis.KVPV_BOT_MANAGER;
  globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
});

test('scenario: mixed equip+holy loot probes equip at 300ms, holy at 2.1s', async () => {
  const callbacks = {}; const sends = { equip: [], holy: [] };
  let equip = [], holy = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: (id, owner, fn) => { callbacks[id] = fn; }, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.equip.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => holy } },
      _xtt: { ins: { oneKeySmelt: ids => sends.holy.push([...ids]) } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  equip = [row(101)]; holy = [row(201)];
  callbacks[5078]([1, 8]); // mixed loot: holy rebuild must not hold equip
  advance(1000); pendingTimer.fn();
  assert.deepEqual(sends.equip, [[101]], 'equip probes at 300ms slot');
  equip = [];
  advance(1500); pendingTimer.fn(); // holy slot 2.1s reached, equip ACK chains
  assert.deepEqual(sends.holy, [[201]], 'holy probes at its 2.1s slot');
  api.stop();
});

test('urgent2: equip list cache refreshed like native quickOneKeyFusion', async () => {
  const sends = []; let refreshed = false;
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: {
        setFusionRank: () => { refreshed = true; },
        getCanFusionItems: () => refreshed ? [row(101)] : [],
        getAnmlFusions: () => [],
      } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [[101]], 'cold cache refreshed before read, not empty forever');
  api.stop();
});

test('urgent2: one blocked UID does not freeze the rest of the batch', async () => {
  let equip = [row(101)]; const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  const dispatchTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 10000).at(-1);
  assert.deepEqual(sends, [[101]]);
  advance(26000); pendingTimer.fn(); // ACK timeout -> blocked, no retry of 101
  assert.equal(api.status().smelt.equip.blocked, true);
  equip = [row(101), row(102)]; // new loot joins while 101 parked
  advance(10000); dispatchTimer.fn(); // 10s scan
  assert.deepEqual(sends, [[101], [102]], 'new item smelts, blocked UID not re-sent');
  api.stop();
});

test('scenario: holy cold cache reports smelt_list_refreshing, not empty', async () => {
  let refreshes = 0;
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [], setSmeltRank: () => { refreshes++; } } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.ok(refreshes >= 1, 'holy refresh kicked');
  assert.equal(api.status().smelt.holy.probeReason, 'smelt_list_refreshing');
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'smelt_holy');
  assert.equal(item?.reason, 'smelt_list_refreshing');
  assert.ok(item.nextAt - Date.now() <= 2100, 'recheck at rebuild landing, not 60s');
  api.stop();
});

test('scenario: equip refresh throwing reports smelt_list_refresh_error', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: {
        setFusionRank: () => { throw new Error('native boom'); },
        getCanFusionItems: () => [], getAnmlFusions: () => [],
      } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [row(201)] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.equip.probeReason, 'smelt_list_refresh_error');
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'smelt_equip');
  assert.equal(item?.reason, 'smelt_list_refresh_error');
  api.stop();
});

test('scenario: guard passes rows but no valid UID reports smelt_no_valid_uid', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [[500000007, 1, null], [500000008, 1, 'x']], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.equip.probeReason, 'smelt_no_valid_uid');
  api.stop();
});

test('scenario: holy all gold rows reports smelt_gold_held_all', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  const goldRow = uid => [500000007, 1, uid, 0, [0, [1]]];
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => {} } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [goldRow(201), goldRow(202)] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.holy.probeReason, 'smelt_gold_held_all');
  api.stop();
});

test('scenario: ready items but RPC missing shows waiting_smelt_rpc in remainingWork', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [] } },
      _oJ: { instance: {} },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const item = api.remainingWork().red_dot.items.find(i => i.id === 'smelt_equip');
  assert.equal(item?.reason, 'waiting_smelt_rpc_ready_1');
  api.stop();
});

test('scenario: status smelt rpcReady distinguishes missing RPC', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [], getAnmlFusions: () => [] } },
      _oJ: { instance: {} },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.equal(api.status().smelt.equip.rpcReady, false);
  assert.equal(api.status().smelt.holy.rpcReady, true);
  api.stop();
});

test('scenario: planner value 1 for hard-gate smelt job', async () => {
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [], getBagLeftNumById: () => 3 } },
      _oJ: { instance: {} },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const job = api.plannerJobs().find(j => j.key === 'reddot:smelt_equip');
  assert.equal(job?.reason, 'waiting_smelt_rpc_ready_1');
  assert.equal(job?.value, 1, 'hard-gate job must not outrank doable work by EV');
  assert.equal(job?.rank, 1, 'smelt top priority rank 1');
  api.stop();
});

test('urgent: smelt top priority sends despite user UI + popup, rank 1', async () => {
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] === 102) };
  globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => true };
  globalThis.__KVPV_USER_UI_UNTIL = now + 60000;
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101), row(102)], getAnmlFusions: () => [], getBagLeftNumById: () => 99 } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sends, [[102]], 'guard-passed only, immediately, despite UI/popup');
  const job = api.plannerJobs().find(j => j.key === 'reddot:smelt_equip');
  assert.equal(job?.rank, 1, 'above event 5 / trial 6');
  api.stop();
  globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
  delete globalThis.__KVPV_USER_UI_UNTIL;
});

test('urgent: smelt survives red-dot module stop (preset off)', async () => {
  let equip = [];
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows.filter(r => r[2] === 102) };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  api.stop(); // preset turns red-dot off
  equip = [row(101), row(102)]; // loot lands while red-dot off
  const smeltTimer = [...started, ...timers].filter(t => !t.timeout && t.ms === 1000).at(-1);
  advance(1000); smeltTimer.fn();
  assert.deepEqual(sends, [[102]], 'guard-passed smelt still sends with red-dot off');
  api.start();
});

test('smelt: large eligible list sends in 25-item RPC chunks, ACK chains next chunk', async () => {
  // One giant c2sOneKeyFusion batch is the server-reject class (error
  // 135016, no ACK): the whole list then parks blocked and quick smelt
  // looks dead with a full bag (Abigail live 2026-12-26). Native
  // SMELT25 batchSize is 25; the red-dot sender must chunk the same.
  let equip = Array.from({ length: 60 }, (_, i) => row(1000 + i));
  const sends = [];
  globalThis.KVPV_SMELT_GUARD = { filter: rows => rows };
  globalThis._Sa = { notify: { on: () => {}, off: () => {} } };
  globalThis._Ba = { ...baseBa(),
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => equip, getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: ids => sends.push([...ids]) } },
    },
    _MT: { immortalsEquipSb: {
      _Mtt: { ins: { getSmeltRank: () => [] } },
      _xtt: { ins: { oneKeySmelt: () => {} } },
    } },
    _Ol: { _C0n: { ins: { oneKeyResolve: () => {} } } },
  };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const started = await load();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const pendingTimer = [...started, ...timers].filter(t => t.ms === 1000).at(-1);
  assert.equal(sends.length, 1, 'first probe sends one batch');
  assert.equal(sends[0].length, 25, 'batch capped at 25 ids, not all 60');
  assert.deepEqual(sends[0], Array.from({ length: 25 }, (_, i) => 1000 + i));
  // statusLite carries the smelt diagnosis for the panel head.
  const lite = api.statusLite();
  assert.equal(lite.smelt.equip.reason, 'waiting_server_ack');
  assert.equal(lite.smelt.equip.readyItems, 60);
  assert.equal(lite.smelt.equip.pendingItems, 25);
  // Server removes chunk 1: ACK tick chains chunk 2 (after cooldown).
  equip = equip.slice(25);
  advance(2000); pendingTimer.fn();
  assert.equal(sends.length, 2, 'ACK chains the next chunk');
  assert.deepEqual(sends[1], Array.from({ length: 25 }, (_, i) => 1025 + i));
  equip = equip.slice(25);
  advance(2000); pendingTimer.fn();
  assert.equal(sends.length, 3, 'final partial chunk chains');
  assert.equal(sends[2].length, 10);
  api.stop();
});

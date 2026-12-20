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
  assert.deepEqual(sends.holy, [], 'holy yields to user UI');
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  advance(1500); pendingTimer.fn();
  assert.deepEqual(sends.holy, [[201]], 'deferred chain fires ~1s after hold clears, not 30s scan');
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
  ba._$a._yo.ins.isInMission = true; // unsafe context: ready but not sent
  globalThis._Ba = { ...ba,
    _Ic: {
      _aQ: { ins: { getCanFusionItems: () => [row(101)], getAnmlFusions: () => [] } },
      _oJ: { instance: { c2sOneKeyFusion: () => { throw new Error('must not send in mission'); } } },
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
  assert.ok(slice(), 'ready smelt slice present');
  callbacks[5078]([1]); // loot: early probe in ~1s
  const item = slice();
  assert.ok(item.nextAt - now <= 1500, `nextAt reflects early probe, got +${item.nextAt - now}ms`);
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

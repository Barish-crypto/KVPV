/* Offline: 403-triage free-claim handlers + catalog-only ids (2026-12-14).
 * Client-verified no-arg claims send one narrow opcode only while their rp
 * is lit and ACK when it clears; triaged KNB/uncertain ids are catalog-only
 * and never dispatched. See RED_DOT_403_TRIAGE.md.
 *   node --test tests/logic/red-dot-403.test.mjs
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
});

test('403 triage: verified free claims send once, catalog-only never dispatch', async () => {
  // 250 camp award + 853 merge reward are implemented; 134 shares the
  // canGetAward flag with 133 (catalog-only). 184/251 gained model-param
  // handlers in round 2 but send nothing without their model data.
  const reds = new Set([250, 853, 134, 184, 251]);
  const rp = { _Uu: new Map([...reds].map(id => [id, 1])), getRpKeyState: id => reds.has(id) };
  const sent = [];
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } } };
  globalThis._v = { ins: { send: (opcode, args) => { sent.push([opcode, args]); } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();

  assert.deepEqual(sent.sort(), [['T0Jm', null], ['Tnfk', null]],
    'only the two verified no-arg claims sent, no args, nothing for catalog-only ids');

  const catalog = globalThis.KVPV_RED_DOT.catalog();
  const byId = new Map(catalog.map(entry => [entry.id, entry]));
  assert.ok(byId.has(134), 'catalog explains leftover red 134');
  assert.equal(byId.get(134).automatic, false, '134 never auto-dispatched');
  assert.match(byId.get(134).route, /catalog-only/);
  assert.equal(byId.get(250).automatic, true);
  assert.equal(byId.get(853).automatic, true);
  assert.equal(byId.get(251).automatic, true, '251 model-param handler registered');
  assert.equal(byId.get(184).automatic, true, '184 direct-buy claim handler registered');

  // No resend while pending; rp clearing is the ACK.
  advance(10000); api.sync();
  assert.equal(sent.length, 2, 'pending claims are not resent');
  reds.delete(250); reds.delete(853);
  rp._Uu = new Map([...reds].map(id => [id, 1]));
  advance(10000); api.sync();
  assert.equal(sent.length, 2, 'ACKed claims stay done');
  assert.ok(api.status().confirmed >= 2, 'rp-clear ACK confirmed both claims');
  api.stop();
});

test('round 2: model-param free claims send exact client args, deferred stay catalog-only', async () => {
  const reds = new Set([251, 125, 183, 184, 479, 1510, 1557, 283, 318, 326,
    333, 653, 1453, 1454, 1456, 1461, 1462, 134, 350, 391]);
  const rp = { _Uu: new Map([...reds].map(id => [id, 1])), getRpKeyState: id => reds.has(id) };
  const sent = [];
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } },
    _W8t: { award: { _pWt: { ins: { isGetConTributeAward: id => id === 7 } } } },
    _Xit: { _nst: { inst: { joinAwardStates: [[0, 2], [0, 1]] } } },
    _zY: { _jY: { instance: { isOpenByType: t => t === 3,
      isDirBuyTypeFitState: t => t === 3,
      getBuyStateById: id => id === 183 ? 1 : 0 } } },
    _x5n: { _LEh: { ins: { getRpByPersonBossId: id => id === 9001,
      getRpByServerBossId: () => false, getTitleRpByBossId: () => false } } },
    _zw: { tower: { _Moa: { ins: { stageAwardState: lv => lv === 30 ? 1 : 2 } } } },
    _FBt: { _EBt: { inst: { rewarTab: { 5: [5, 1], 6: [6, 2] } } } },
    __Ft: { _pFt: { instance: { state: 1, list: [[11, 0], [12, 2]] } } },
    _Nf: { _Cf: { instance: { curVipLv: 52, canReceive: lv => lv === 51 ? 1 : 0 } } },
    _itt: { _ntt: { instance: { happyVal: 50, gotAwardIs: [],
      getHappyAwardInfo: () => [50, 3] } } },
    _Dvt: { _Hvt: { ins: { lastMyRank: 2, getAwardsState: () => 0 } } },
    _a5n: { _zva: { ins: { taskGradeDic: { 21: [21, 0, 0, 1] },
      taskSeasonDic: { 22: [22, 0, 1, 1] }, isActiveGold: true,
      isLvAwardGet: t => t === 0, level: 5, awardLvNormal: 4, awardLvGold: 5 } } },
    _LI: { _E6a: { ins: { awardState: id => id === 31 ? 1 : 0 } } } };
  globalThis._ft = {
    __ci: { ins: { getCampScoreCfg: () => [[7, 100], [8, 200]] } },
    _VY: { ins: { getValsByTypeAndField: (t, f) => t === 3 && f === 0 ? [182, 183, 184] : [] } },
    _kEh: { ins: { getBossIds: () => [9001] } },
    _MEh: { ins: { getBossIds: () => [] } },
    _CEh: { ins: { getIds: () => [] } },
    _lGh: { ins: { getStageCfgs: () => [[0, 30]] } },
    _uXs: { ins: { getRewardsByRank: () => [[1, 1]] } },
    _JUh: { ins: { getCfgsByType: t => t === 2 ? [[31]] : [[32]] } } };
  globalThis._v = { ins: { send: (opcode, args) => { sent.push([opcode, args]); } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();

  const expect = [['T0xp', [12]], ['T0zw', null], ['TApW', [5]], ['TApt', [51]],
    ['TBMe', [9001]], ['TMAw', [183]], ['TWev', [3]], ['TXhz', [31]],
    ['TdSW', [7]], ['TbuB', null], ['TmcL', [21, 0]], ['Tmey', [1]], ['Tzix', [30]]];
  assert.deepEqual(sent.sort(), expect.sort(),
    'exact client opcode+arg per claim; state-0 direct-buy pack and deferred ids send nothing');

  const catalog = globalThis.KVPV_RED_DOT.catalog();
  const byId = new Map(catalog.map(entry => [entry.id, entry]));
  for (const id of [134, 350, 391]) {
    assert.equal(byId.get(id).automatic, false, `${id} stays catalog-only`);
    assert.match(byId.get(id).route, /catalog-only/);
  }
  assert.match(byId.get(391).route, /05-event-manager/, '391 reason names owning lane');

  // No resend while pending; rp clearing is the ACK.
  advance(10000); api.sync();
  assert.equal(sent.length, expect.length, 'pending claims are not resent');
  reds.clear();
  rp._Uu = new Map();
  advance(10000); api.sync();
  assert.equal(sent.length, expect.length, 'ACKed claims stay done');
  assert.ok(api.status().confirmed >= expect.length, 'rp-clear ACK confirmed claims');
  api.stop();
  delete globalThis._ft;
});

test('free treasure: red dot detects change, opcode TWeX [type,0,false,false] runs on model state', async () => {
  // Red dot is intentionally OFF: the free draw must still be called from
  // model state (isFirst + isFcOpenByType), not gated by the dot being lit.
  const rp = { _Uu: new Map(), getRpKeyState: () => false };
  const sent = [];
  let first = true;
  const treasure = { isFirst: () => first, isFcOpenByType: () => true,
    getValue: () => 1, getNum: () => 1, getTimes: () => 0, xbRep: [],
    c_sendXunBao: () => { throw Error('free treasure must not use model send path'); } };
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } }, _ze: { _Ve: { ins: treasure } } };
  globalThis._v = { ins: { send: (opcode, args) => { sent.push([opcode, args]); } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  assert.deepEqual(sent, [['TWeX', [0, 0, false, false]]],
    'one free draw via exact client opcode, no 10x/50x, no key/ingot spend');
  assert.match(globalThis.KVPV_RED_DOT.catalog().find(e => e.id === 260).route, /TWeX/);
  advance(10000); api.sync();
  assert.equal(sent.length, 1, 'no resend while pending ACK');
  // Server ACK: isFirst flips false and state signature changes.
  first = false; treasure.getValue = () => 2;
  advance(10000); api.sync();
  assert.equal(sent.length, 1, 'no draw after daily free turn consumed');
  api.stop();
});

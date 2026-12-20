/* Lane 18 PvP round 6 pins:
 * 71-kiem-khieu-basic: no native target inside scene 84 must re-acquire
 * via native selectTar find-player/find-monster instead of idling.
 * 65-marry-arena: free-refresh ACK is getCanRef flipping false; the
 * opponent list may mutate in place, identity change is not required.
 *   node --test tests/logic/pvp-lane18-round6.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis._C = { _Mn: { _Cn: { currentID: 8501 } },
  _Ba: { instance: { getRole: () => role } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 84] } } };
globalThis._d = { _Yct: { _Het: 'het', _Eet: 'eet' } };

const selects = [];
let target = null;
const combat = { get target() { return target; }, isValidTarget: () => false, isValidRange: () => false };
const role = { getComponent: k => (k === 'het' ? combat : {}) };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false,
    selectTar: (t, id) => selects.push([t, id]) } } },
};
const basic = await import('../../esm/modules/71-kiem-khieu-basic.mjs');
basic.initialize();
const kk = globalThis.KVPV_KIEM_KHIEU_BASIC;

test('kiem-khieu basic re-acquires target, alternates player/monster', () => {
  assert.deepEqual(selects, [[2, -1]], 'find player first on no target');
  kk.tick();
  assert.equal(selects.length, 1, 'bounded, no spam');
  now += 3100; kk.tick();
  assert.deepEqual(selects, [[2, -1], [1, -1]], 'then find monster: '+JSON.stringify(kk.status()));
  target = { isValid: true, property: { get: k => (k === 'type' ? 4 : null) } };
  now += 3100; kk.tick();
  assert.equal(selects.length, 2, 'valid target stops retargeting');
  assert.equal(kk.status().retargets, 2);
});

test('marry refresh confirms on canRef flip even if list mutated in place', async () => {
// --- 65 marry refresh in-place list mutation ---
const list = [[0, 5000, 2, 0]]; // stronger than team: refresh path
let canRef = true;
const model = {
  getRemainCount: () => 1, getWifeInfo: () => [1, 2],
  getFightInfo: () => list, getTotalFightVal: () => 1000,
  getCanRef: () => canRef, hasDailyAwd: () => false,
  getDailyState: () => ({ seg: 1 }), getCurScore: () => 0,
  getCurLev: () => 0, getSegAwdList: () => [], hasLastTimeReward: () => false,
};
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, statusLite: () => null } } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _sst: { _Cht: { inst: { rqEtScene() {} } } },
  _Yo: { marryFight: { _Z9t: { ins: model }, _qGt: { ins: {
    GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {}, GetMarryArenaChallengeList() {},
    FlushMarryArenaChallengeList: () => { canRef = false; list[0][1] = 400; },
  } } } },
};
  const marry = await import('../../esm/modules/65-marry-arena.mjs');
  marry.initialize();
  const arena = globalThis.KVPV_MARRY_ARENA;
  assert.equal(arena.status().reason, 'free_refresh_requested');
  now += 6000; arena.sync();
  assert.equal(arena.status().confirmed, 1, 'refresh ACKed without list identity change');
  assert.equal(arena.status().pending?.kind, 'battle', 'refresh confirmed, weaker list enters battle same tick');
});

/* Lane 18 PvP round 19: invariant 14 — reconnect (native model
 * object identity swaps mid-pending) never resends the pending RPC;
 * modules resync from fresh server state instead.
 * 65: battle pending, model swapped with remain count dropped.
 * 87: claim pending, data swapped to claimed state.
 *   node --test tests/logic/pvp-lane18-round19.test.mjs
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
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, statusLite: () => null } } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
let entries = 0, claims = 0;
const marryModel = (remain, won = 0) => ({
  getFightInfo: () => [[0, 400, 2, won]], getWifeInfo: () => [1, 2],
  getTotalFightVal: () => 1000, getRemainCount: () => remain,
  getCanRef: () => false, hasDailyAwd: () => false,
  getDailyState: () => ({ seg: 1 }), getCurScore: () => 0,
  getCurLev: () => 0, getSegAwdList: () => [], hasLastTimeReward: () => false,
});
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false, isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: true } } },
  _Yo: { marryFight: { _Z9t: { ins: marryModel(3) }, _qGt: { ins: { rqMarryArenaChallenge() {},
      FlushMarryArenaChallengeList() {}, GetMarryArenaDailyAward() {},
      GetMarryArenaSeasonAward() {}, GetMarryArenaSegAward() {}, GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {}, GetMarryArenaChallengeList() {} } } },
    _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { entries++; return true; } } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: { _Z5t: { inst: { crossServerCopyAchievement: [[42, 0, 1]] } },
    _Rhn: { ins: { GetCrossServerCopyAchievementInfo() {},
      GetCrossServerCopyAchievementReward: () => claims++ } } },
};

test('invariant 14: reconnect identity swap resends nothing', async () => {
  const m65 = await import('../../esm/modules/65-marry-arena.mjs');
  m65.initialize();
  const arena = globalThis.KVPV_MARRY_ARENA;
  now += 6000; arena.sync();
  assert.equal(entries, 1, 'battle entry sent once');
  assert.equal(arena.status().pending?.kind, 'battle');
  // Reconnect: brand-new model object, server says remain 3 -> 2, won.
  globalThis._Ba._Yo.marryFight._Z9t.ins = marryModel(2, 1);
  now += 6000; arena.sync();
  assert.equal(entries, 1, 'no duplicate entry after reconnect');
  assert.equal(arena.status().confirmed, 1, 'pending confirmed from fresh state');

  const m87 = await import('../../esm/modules/87-crossserver-achievements.mjs');
  m87.initialize();
  const ach = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;
  ach.tick();
  assert.equal(claims, 1, 'claim sent once');
  globalThis._Ba._gg._Z5t.inst = { crossServerCopyAchievement: [[42, 0, 2]] };
  now += 60000; ach.tick();
  assert.equal(claims, 1, 'no duplicate claim after reconnect');
  assert.equal(ach.status().acked, 1, 'claim acked from fresh state');
});

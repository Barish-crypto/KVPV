/* Marry arena free awards (65): client-verified native claims the bot
 * never made — GetMarryArenaDailyAward(seg) when hasDailyAwd(), and
 * GetMarryArenaSegAward(seg) per unclaimed seg <= curLev (score > 0).
 * One claim per tick, ACK by model state change, bounded retry.
 *   node --test tests/logic/marry-arena-awards.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const claims = [];
const model = {
  daily: true, season: true, segClaimed: [2],
  getRemainCount: () => 0,
  getWifeInfo: () => [1, 2],
  getFightInfo: () => [[0, 500, 2, 0]],
  getTotalFightVal: () => 1000,
  getCanRef: () => false,
  hasDailyAwd: () => model.daily,
  getDailyState: () => ({ seg: 3, state: model.daily ? 0 : 2 }),
  getCurScore: () => 100,
  getCurLev: () => 3,
  getSegAwdList: () => model.segClaimed,
  hasLastTimeReward: () => model.season,
  hasSatgeAwd: () => model.segClaimed.length < 3,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _sst: { _Cht: { inst: { rqEtScene() {} } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: {
      GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {}, FlushMarryArenaChallengeList() {},
      GetMarryArenaDailyAward: seg => { claims.push(['daily', seg]); model.daily = false; },
      GetMarryArenaSegAward: seg => { claims.push(['seg', seg]); model.segClaimed.push(seg); },
      GetMarryArenaSeasonRankAward: () => { claims.push(['season', 0]); model.season = false; },
    } },
  } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis.KVPV = { core: { scene: {
  acquire: () => true, renew() {}, release() {}, statusLite: () => null,
} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'daily' }) }; // awards claim despite busy daily
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();
const arena = globalThis.KVPV_MARRY_ARENA;

test('daily then unclaimed segment awards claimed once each, ACK-tracked', () => {
  assert.deepEqual(claims, [['daily', 3]], 'daily award first, even with 0 turns');
  now += 6000; arena.sync();
  assert.deepEqual(claims, [['daily', 3], ['season', 0]], 'season award next');
  now += 6000; arena.sync();
  assert.deepEqual(claims.at(-1), ['seg', 1], 'seg 1 unclaimed');
  now += 6000; arena.sync();
  assert.deepEqual(claims.at(-1), ['seg', 3], 'seg 2 already claimed, seg 3 next');
  now += 6000; arena.sync();
  assert.equal(claims.length, 4, 'nothing left to claim');
  assert.equal(arena.status().award, null);
  const st = arena.status();
  assert.deepEqual([st.dailyAward, st.seasonAward, st.segAward, st.curLev, st.curScore],
    [false, false, false, 3, 100]);
  assert.equal(st.segAwardsClaimable, 0);
});

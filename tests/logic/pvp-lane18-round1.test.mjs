/* Lane 18 PvP round 1 pins:
 * 65-marry-arena: an award whose ACK never lands must not loop claim/wait
 * forever and starve free battle turns — after 3 failures the award is
 * deferred 10 minutes and battle proceeds; deferral is not permanent.
 * 71-kiem-khieu: registration c2sName(1581) swallowed once must retry on
 * cooldown while enterInfo[1] stays 0, and stop once registered.
 *   node --test tests/logic/pvp-lane18-round1.test.mjs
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
globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = v; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'rảnh' }) };
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, statusLite: () => null } } };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };

// --- 65 marry arena: daily award never ACKs, weaker opponent waiting ---
const claims = [], entries = [];
const marryModel = {
  getRemainCount: () => 1,
  getWifeInfo: () => [1, 2],
  getFightInfo: () => [[0, 500, 2, 0]],
  getTotalFightVal: () => 1000,
  getCanRef: () => false,
  hasDailyAwd: () => true, // server never confirms the claim
  getDailyState: () => ({ seg: 3 }),
  getCurScore: () => 0,
  getCurLev: () => 0,
  getSegAwdList: () => [],
  hasLastTimeReward: () => false,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => entries.push(a) } } },
  _Yo: { marryFight: {
    _Z9t: { ins: marryModel },
    _qGt: { ins: {
      GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {}, GetMarryArenaChallengeList() {},
      FlushMarryArenaChallengeList() {},
      GetMarryArenaDailyAward: seg => claims.push(seg),
    } },
  } },
};
const marry = await import('../../esm/modules/65-marry-arena.mjs');
marry.initialize();
const arena = globalThis.KVPV_MARRY_ARENA;

test('marry: unACKed award defers after 3 fails, battle runs, defer expires', () => {
  assert.deepEqual(claims, [3], 'daily award claimed first');
  now += 31000; arena.sync();
  assert.deepEqual(claims, [3, 3], 'first ACK timeout retries');
  now += 31000; arena.sync();
  assert.deepEqual(claims, [3, 3, 3], 'second ACK timeout retries');
  assert.equal(entries.length, 0, 'battle still behind award retries');
  now += 31000; arena.sync();
  assert.equal(claims.length, 3, 'third failure defers instead of reclaiming');
  assert.equal(entries.length, 1, 'free battle turn finally runs');
  assert.deepEqual(entries[0], [2391, 2, [1]]);
  assert.equal(arena.status().awardFails['daily/3'].n, 3);
  // Battle pending never enters: ACK timeout releases, then after the
  // 10-minute deferral the award is claimable again (not blacklisted).
  now += 11 * 60000; arena.sync(); // pending timeout -> retryAfter +30s
  now += 31000; arena.sync();
  assert.equal(claims.length, 4, 'award retried after deferral expires');
});

// --- 71 kiem khieu: registration click swallowed, then lands ---
const regs = [], queries = [];
const end = now + 3600000;
const kiemModel = {
  enterInfo: [0, 0, 0, []],
  stageStat: 0, isChampion: false, matchCd: 0,
  getSceneState1: () => [0, 0, 2, 0, end, 0, 0, true],
  reqInfo: (...a) => queries.push(a),
};
globalThis._Sa = { get svrTime() { return now; } };
globalThis._ft = {
  _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } },
  _UAh: { ins: { getRewardCfgByType: () => [] } },
};
globalThis._Ba = {
  ...globalThis._Ba,
  _T_t: { _k_t: { ins: kiemModel }, _O3n: { ins: { reqHurtReward() {}, reqKeepOutSize() {} } } },
  _a2t: { _P3n: { ins: { c2sName: id => regs.push(id) } } },
};
const kiem = await import('../../esm/modules/71-kiem-khieu.mjs');
kiem.initialize();
const kk = globalThis.KVPV_KIEM_KHIEU;

test('kiem-khieu: swallowed registration retries on cooldown, stops when registered', () => {
  assert.deepEqual(regs, [1581], 'registered once at window open');
  kk.sync();
  assert.deepEqual(regs, [1581], 'no spam inside cooldown');
  now += 21000; kk.sync();
  assert.deepEqual(regs, [1581, 1581], 're-registers after cooldown while enterInfo[1]=0');
  assert.equal(queries.length, 2, 're-queries enter info with each registration');
  kiemModel.enterInfo = [0, 5, 0, []];
  now += 21000; kk.sync();
  assert.deepEqual(regs, [1581, 1581], 'stops once registered');
  assert.equal(kk.status().registered, true);
  assert.equal(kk.status().registerRetries, 2);
});

/* Lane 18 PvP round 20: invariant 15 — system clock jumps (NTP/manual)
 * neither wedge pending/backoff forever nor spam retries.
 * 87: defer armed, clock jumps back 2h -> no early retry, no spam;
 *     clock restored past defer -> retry resumes.
 * 65: battle pending, clock jumps forward 1h -> ACK timeout releases
 *     lease once, no entry resend storm.
 *   node --test tests/logic/pvp-lane18-round20.test.mjs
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
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
let claims = 0, entries = 0;
const marryModel = {
  getFightInfo: () => [[0, 400, 2, 0]], getWifeInfo: () => [1, 2],
  getTotalFightVal: () => 1000, getRemainCount: () => 3,
  getCanRef: () => false, hasDailyAwd: () => false,
  getDailyState: () => ({ seg: 1 }), getCurScore: () => 0,
  getCurLev: () => 0, getSegAwdList: () => [], hasLastTimeReward: () => false,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false, isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: true } } },
  _Yo: { marryFight: { _Z9t: { ins: marryModel }, _qGt: { ins: {
      GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {}, GetMarryArenaChallengeList() {},
      FlushMarryArenaChallengeList() {} } } },
    _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { entries++; return true; } } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: { _Z5t: { inst: { crossServerCopyAchievement: [[42, 0, 1]] } },
    _Rhn: { ins: { GetCrossServerCopyAchievementInfo() {},
      GetCrossServerCopyAchievementReward: () => claims++ } } },
};

test('invariant 15: clock jumps neither wedge nor spam', async () => {
  const m87 = await import('../../esm/modules/87-crossserver-achievements.mjs');
  m87.initialize();
  const ach = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;
  ach.tick();
  assert.equal(claims, 1);
  // burn 3 ACK timeouts -> 30min defer
  for (let i = 0; i < 3; i++) { now += 31000; ach.tick(); now += 6000; ach.tick(); }
  const deferredClaims = claims;
  now -= 2 * 3600 * 1000; // clock jumps back 2h
  ach.tick(); ach.tick();
  assert.equal(claims, deferredClaims, 'no retry spam after backward jump');
  now += 2 * 3600 * 1000 + 31 * 60000; // restored, past defer
  ach.tick();
  assert.equal(claims, deferredClaims + 1, 'retry resumes, not wedged forever');

  const m65 = await import('../../esm/modules/65-marry-arena.mjs');
  m65.initialize();
  const arena = globalThis.KVPV_MARRY_ARENA;
  now += 6000; arena.sync();
  assert.equal(entries, 1, 'battle entry sent');
  now += 3600 * 1000; // clock jumps forward 1h mid-pending
  arena.sync();
  assert.equal(arena.status().pending, null, 'ACK timeout released pending');
  assert.ok(entries <= 2, 'at most one bounded re-entry, no storm: ' + entries);
  ach.stop(); arena.stop();
});

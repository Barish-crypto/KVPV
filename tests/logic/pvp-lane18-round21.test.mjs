/* Lane 18 PvP round 21: invariant 16 — duplicate-tab fencing at
 * module level: when the scene lease is held elsewhere (other tab /
 * daily owner), 65 sends no battle entry; when the lease frees, entry
 * resumes. Host actor-claim prevents duplicate FULL injection; this
 * pins the module-side lease gate.
 *   node --test tests/logic/pvp-lane18-round21.test.mjs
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
let leaseFree = false;
globalThis.KVPV = { core: { scene: { acquire: () => leaseFree, renew() {}, release() {}, statusLite: () => null } } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
let entries = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false, isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: true } } },
  _Yo: { marryFight: { _Z9t: { ins: {
      getFightInfo: () => [[0, 400, 2, 0]], getWifeInfo: () => [1, 2],
      getTotalFightVal: () => 1000, getRemainCount: () => 3,
      getCanRef: () => false, hasDailyAwd: () => false,
      getDailyState: () => ({ seg: 1 }), getCurScore: () => 0,
      getCurLev: () => 0, getSegAwdList: () => [], hasLastTimeReward: () => false,
    } }, _qGt: { ins: { GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {}, FlushMarryArenaChallengeList() {} } } },
    _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { entries++; return true; } } } },
};

test('invariant 16: lease held elsewhere blocks entry, frees resume', async () => {
  const m65 = await import('../../esm/modules/65-marry-arena.mjs');
  m65.initialize();
  const arena = globalThis.KVPV_MARRY_ARENA;
  now += 6000; arena.sync(); now += 6000; arena.sync();
  assert.equal(entries, 0, 'no entry while lease held by other owner');
  leaseFree = true;
  now += 6000; arena.sync();
  assert.equal(entries, 1, 'entry resumes when lease frees');
  arena.stop();
});

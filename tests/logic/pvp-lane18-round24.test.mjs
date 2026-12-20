/* Lane 18 PvP round 24: invariant 19 — opponent vanishes from the
 * list mid-pending: 65 does not wedge waiting for that opponent's
 * ACK; pending releases on ACK timeout and the module moves on.
 *   node --test tests/logic/pvp-lane18-round24.test.mjs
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
let list = [[0, 400, 2, 0]], entries = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false, isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: true } } },
  _Yo: { marryFight: { _Z9t: { ins: {
      getFightInfo: () => list, getWifeInfo: () => [1, 2],
      getTotalFightVal: () => 1000, getRemainCount: () => 3,
      getCanRef: () => false, hasDailyAwd: () => false,
      getDailyState: () => ({ seg: 1 }), getCurScore: () => 0,
      getCurLev: () => 0, getSegAwdList: () => [], hasLastTimeReward: () => false,
    } }, _qGt: { ins: { GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {}, FlushMarryArenaChallengeList() {} } } },
    _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { entries++; return true; } } } },
};

test('invariant 19: opponent vanishes mid-pending, no wedge', async () => {
  const mod = await import('../../esm/modules/65-marry-arena.mjs');
  mod.initialize();
  const arena = globalThis.KVPV_MARRY_ARENA;
  now += 6000; arena.sync();
  assert.equal(entries, 1);
  assert.equal(arena.status().pending?.kind, 'battle');
  list = []; // opponent gone, no ACK ever
  now += 61000; arena.sync();
  assert.equal(arena.status().pending, null, 'pending released on ACK timeout');
  assert.equal(arena.status().reason, 'ack_timeout_released');
  list = [[0, 400, 2, 0]]; // opponent back after retry backoff
  now += 61000; arena.sync(); now += 6000; arena.sync();
  assert.ok(entries >= 2, 'module moves on and re-enters, entries=' + entries);
  arena.stop();
});

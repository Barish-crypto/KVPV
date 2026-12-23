/* Arena countdown units: native getRefFightCtDown/getFightFlushTime are
 * ms timestamps (client _gBn divides diff by 36e5); status *InSec fields
 * returned the raw ms diff, 1000x too large for planner consumers.
 *   node --test tests/logic/marry-arena-countdown-units.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.KVPV_MARRY_ARENA = { _handoff: () => ({ actor: 'actor1',
  outcomes: { wins: 3, losses: 0, scoreGain: 75, lastTier: 2, lastWon: true } }),
  stop() {} };
let enteredTier = null;
const list = [[1, 300, 1, 0], [2, 900, 4, 0], [3, 2000, 4, 0]];
const model = {
  getRemainCount: () => 3, getFightInfo: () => list, getWifeInfo: () => [1, 2],
  getTotalFightVal: () => 1000, getCurScore: () => 100, getCanRef: () => false,
  hasDailyAwd: () => false, hasLastTimeReward: () => false,
  getRefFightCtDown: () => 1700000120000, getFightFlushTime: () => 1700000060000,
  getSegAwdList: () => [], getCurLev: () => 1,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {} } } } },
  _sst: { _Cht: { inst: { rqEtScene: (scene, tier) => { enteredTier = tier; } } } },
  _Co: { _Mo: { ins: { auto: false } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis.KVPV = { core: { scene: { acquire: () => true, release() {}, renew() {} } } };
globalThis._Sa = { svrTime: 1700000000000 };
globalThis.KVPV_DAILY = { quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();

test('countdown fields are seconds, not ms', () => {
  const st = globalThis.KVPV_MARRY_ARENA.status();
  assert.equal(st.freeRefreshInSec, 120);
  assert.equal(st.turnRestoreInSec, 60);
});

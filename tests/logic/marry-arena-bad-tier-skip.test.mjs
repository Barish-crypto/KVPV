/* Arena proven-bad tier skip: only the first candidate was shifted, so
 * a second proven-bad tier still got fought while a good weaker tier
 * remained. Skip every proven-bad tier while alternatives exist.
 *   node --test tests/logic/marry-arena-bad-tier-skip.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.KVPV_MARRY_ARENA = { _handoff: () => ({ actor: 'actor1',
  outcomes: { wins: 3, losses: 1, scoreGain: 75, lastTier: 2, lastWon: true,
    byTier: { 4: { wins: 0, losses: 2, gain: 0 }, 3: { wins: 0, losses: 1, gain: 0 } } } }),
  stop() {} };
let enteredTier = null;
const list = [[1, 300, 1, 0], [2, 900, 4, 0], [3, 800, 3, 0]];
const model = {
  getRemainCount: () => 3, getFightInfo: () => list, getWifeInfo: () => [1, 2],
  getTotalFightVal: () => 1000, getCurScore: () => 100, getCanRef: () => false,
  hasDailyAwd: () => false, hasLastTimeReward: () => false,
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
globalThis.KVPV_DAILY = { quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();

test('all proven-bad tiers skipped while a good weaker tier remains', () => {
  assert.equal(enteredTier, 1);
  assert.equal(globalThis.KVPV_MARRY_ARENA.status().outcomes.wins, 3);
});

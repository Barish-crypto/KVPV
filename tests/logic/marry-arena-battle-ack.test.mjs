/* Arena battle ACK: return confirmation required a new fight-list array
 * reference; an in-place server update (row state 1, count dropped) never
 * confirmed and the lease sat until the 10min cap.
 *   node --test tests/logic/marry-arena-battle-ack.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.KVPV_MARRY_ARENA = { _handoff: () => ({ actor: 'actor1',
  outcomes: { wins: 3, losses: 0, scoreGain: 75, lastTier: 2, lastWon: true } }),
  stop() {} };
let enteredTier = null; let remain = 3;
const list = [[1, 300, 1, 0], [2, 900, 4, 0], [3, 2000, 4, 0]];
const model = {
  getRemainCount: () => remain, getFightInfo: () => list, getWifeInfo: () => [1, 2],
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

test('battle return confirmed with in-place list update', () => {
  const api = globalThis.KVPV_MARRY_ARENA;
  api.sync(); // enter strongest beatable tier 4
  assert.equal(enteredTier, 4, api.status().reason);
  list[1][3] = 1; remain = 2; // server result, same array reference
  api.sync();
  assert.equal(api.status().reason, 'battle_return_confirmed');
  assert.equal(api.status().outcomes.wins, 4);
});

/* Arena loss ACK: a fast loss never observed in map 2391 (count dropped,
 * no won row) never confirmed; the loss outcome was lost and entry
 * backoff escalated as if refused.
 *   node --test tests/logic/marry-arena-loss-ack.test.mjs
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
  remain = 2; // turn consumed, no won row, map never observed
  api.sync();
  assert.equal(api.status().reason, 'battle_return_confirmed');
  assert.equal(api.status().outcomes.losses, 1);
});

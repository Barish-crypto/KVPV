/* Arena refresh ACK: server may mutate the fight list in place; ACK
 * required a new array reference AND canRef false, so an in-place update
 * timed out. canRef flipping false is the ACK signal.
 *   node --test tests/logic/marry-arena-refresh-ack.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.KVPV_MARRY_ARENA = { _handoff: () => ({ actor: 'actor1',
  outcomes: { wins: 3, losses: 0, scoreGain: 75, lastTier: 2, lastWon: true } }),
  stop() {} };
let enteredTier = null;
const list = [[3, 2000, 4, 0]]; let canRef = true; let flushes = 0;
const model = {
  getRemainCount: () => 3, getFightInfo: () => list, getCanRef: () => canRef, getWifeInfo: () => [1, 2],
  getTotalFightVal: () => 1000, getCurScore: () => 100,
  hasDailyAwd: () => false, hasLastTimeReward: () => false,
  getSegAwdList: () => [], getCurLev: () => 1,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {}, FlushMarryArenaChallengeList() { flushes++; } } } } },
  _sst: { _Cht: { inst: { rqEtScene: (scene, tier) => { enteredTier = tier; } } } },
  _Co: { _Mo: { ins: { auto: false } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis.KVPV = { core: { scene: { acquire: () => true, release() {}, renew() {} } } };
globalThis.KVPV_DAILY = { quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();

test('refresh ACK on canRef flip with same list reference', () => {
  const api = globalThis.KVPV_MARRY_ARENA;
  api.sync(); // refresh requested (no beatable opponent, canRef true)
  assert.equal(flushes, 1, api.status().reason);
  canRef = false; // server ACK, list mutated in place (same reference)
  api.sync();
  assert.equal(api.status().reason, 'free_refresh_confirmed');
});

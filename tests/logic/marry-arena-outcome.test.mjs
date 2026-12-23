/* Arena outcome learning (65): battle return records win/loss and score
 * gain from server state, so opponent choice can use real reward data.
 *   node --test tests/logic/marry-arena-outcome.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let mapId = 100, score = 100, remain = 3;
const list = [[1, 500, 2, 0]];
const model = {
  getRemainCount: () => remain, getFightInfo: () => list,
  getTotalFightVal: () => 1000, getCurScore: () => score,
  getCanRef: () => false, hasDailyAwd: () => false,
  hasLastTimeReward: () => false, getSegAwdList: () => [],
  getCurLev: () => 1,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { get isCommonScene() { return mapId !== 2391; } },
    _yo: { ins: { isInMission: false } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaInfo() {}, GetMarryArenaRankInfo() {},
      GetMarryArenaChallengeList() {} } } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { mapId = 2391; } } } },
  _Co: { _Mo: { ins: { auto: false } } },
};
globalThis._C = { _Mn: { _Cn: { get currentID() { return mapId; } } } };
globalThis.KVPV = { core: { scene: { acquire: () => true, release() {}, renew() {} } } };
// Wife data is read through the model in tick(); provide via fight info path.
model.getWifeInfo = () => [1, 2];
globalThis.KVPV_DAILY = { quickState: () => ({ running: false, job: 'rảnh' }) };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();
const arena = globalThis.KVPV_MARRY_ARENA;

test('won battle records tier, win and score gain', () => {
  assert.equal(arena.status().reason, 'single_free_turn_battle_requested');
  arena.sync(); // inside battle
  assert.equal(arena.status().reason, 'native_arena_battle');
  mapId = 100; remain = 2; score = 125; list[0][3] = 1;
  arena.sync();
  const o = arena.status().outcomes;
  assert.deepEqual([o.wins, o.losses, o.scoreGain, o.lastTier, o.lastWon],
    [1, 0, 25, 2, true]);
  const { avgBattleMs, winRatePct, avgGainPerWin, gainPerMinute, battles, lossRatePct, proven, winsNeededForProven, gainPerBattle, avgBattleSec, plannerReady, plannerScore, plannerTier, sampleEnough, sampleNeeded, samplePct, plannerTrust, trustScore, confidence, readinessScore, plannerAction, nextStep, blocker, plannerPriority, urgency, expectedValue, evTier, plannerRank, decision, go, hold, skip, active, idle, ...persisted } = o;
  assert.ok(avgBattleMs >= 0);
  assert.equal(winRatePct, 100);
  assert.equal(avgGainPerWin, 25);
  assert.ok(gainPerMinute > 0);
  assert.equal(battles, 1);
  assert.equal(lossRatePct, 0);
  assert.equal(proven, false);
  assert.equal(winsNeededForProven, 2);
  assert.equal(gainPerBattle, 25);
  assert.ok(avgBattleSec >= 0);
  assert.equal(plannerReady, false);
  assert.equal(plannerScore, 0);
  assert.equal(plannerTier, 'low');
  assert.equal(sampleEnough, false);
  assert.equal(sampleNeeded, 2);
  assert.equal(samplePct, 33);
  assert.equal(plannerTrust, 'learning');
  assert.equal(trustScore, 33);
  assert.equal(confidence, 'low');
  assert.equal(readinessScore, 67);
  assert.equal(plannerAction, 'collect_wins');
  assert.equal(nextStep, 'fight_weakest');
  assert.equal(blocker, 'wins_too_few');
  assert.equal(plannerPriority, 35);
  assert.equal(urgency, 'low');
  assert.equal(expectedValue, 0);
  assert.equal(evTier, 'low');
  assert.equal(plannerRank, 3);
  assert.equal(decision, 'skip');
  assert.equal(go, false);
  assert.equal(hold, false);
  assert.equal(skip, true);
  assert.equal(active, false);
  assert.equal(idle, true);
  assert.deepEqual(JSON.parse(store['kvpv.arena.outcomes.v1.actor1']), persisted,
    'outcomes persist across reload');
});

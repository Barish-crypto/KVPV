/* Lilian/team rewards (88) round 39: guild executors (blessing, ht,
 * dial, box) claim rewards but remainingWork() did not report them,
 * so the quest-first far-ring gate could enter while a guild reward
 * sat claimable. Mirror the gates read-only in remainingWork.
 * Gate visibility: 0 guild items -> all claimable guild items.
 *   node --test tests/logic/lilian-team-guild-remaining-work.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
const faction = { fctId: 9, lv: 3, ht: 500, hrtAwardLst: [0],
  dialInfo: [0, 0, 0, 0], mineBoxLst: [], cpInfo: [1800000] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Sa = { getCfg: (n) => n === 'faction_boss_award'
  ? [[3, [100, 300, 900]]] : [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Co: { _Mo: { ins: { curLv: 100 } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [[1001, 2]], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
  _We: { _eJ: { inst: faction },
    _Oe: { inst: { getBlsAward() {}, getHtAward() {}, fctTurn() {}, getBoxAward() {} } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('guild boss copy window reported unknown, not invisible', () => {
  const item = rewards.remainingWork().items.find(x => x.id === 'guild-boss-copy');
  assert.ok(item, 'guild boss copy item present');
  assert.equal(item.state, 'unknown');
  assert.equal(item.reason, 'guild_boss_copy_unautomated');
  assert.ok(item.deadlineMs > Date.now(), 'scenario: planner knows copy window deadline');
  assert.equal(item.rank, 30, 'boss copy ranks with team work, not rewards');
  assert.ok(item.nextAt > Date.now(), 'scenario: guild refresh nextAt for planner');
});

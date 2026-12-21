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
const faction = { fctId: 9, lv: 3, ht: 500, hrtAwardLst: [0], post: 1, rank: 5, name: 'TienMinh', title: 'DanhHieu', mbLst: [[0,'11111'],[0,'22222']],
  dialInfo: [0, 0, 1, 2], cpInfo: [60000], cpManCount: 7, bsHp: 12345, mineBoxLst: [[501, '11111', 0, 0, 0, 4]] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Sa = { getCfg: (n) => n === 'faction_boss_award'
  ? [[3, [100, 300, 900]]] : [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', contri: 999 } } },
  _Co: { _Mo: { ins: { curLv: 100 } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [[1001, 1]], getOtherValue: (i) => i===3?1:0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [[1,0,1]], _wzn: {2:[2,0,1]} } },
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

test('status exposes guild summary', () => {
  const g = rewards.status().guild;
  assert.ok(g, 'guild summary present');
  assert.equal(g.fctId, 9);
  assert.equal(g.freeDial, 2);
  assert.equal(g.boxClaimable, 1);
  assert.equal(g.post, 1);
  assert.equal(g.members, 2);
  assert.equal(g.rank, 5);
  assert.equal(g.name, 'TienMinh');
  assert.equal(g.cpManCount, 7);
  assert.equal(g.bsHp, 12345);
  assert.equal(g.contri, 999);
  assert.equal(g.title, 'DanhHieu');
  assert.equal(rewards.status().team.achievementClaimable, 1);
  assert.equal(rewards.status().team.taskClaimable, 1);
  assert.equal(rewards.status().lilianSummary.taskClaimable, 1);
  assert.equal(rewards.status().lilianSummary.dailyClaimable, true);
});

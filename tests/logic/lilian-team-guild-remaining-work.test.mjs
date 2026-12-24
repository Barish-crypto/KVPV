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
  dialInfo: [0, 0, 1, 2], mineBoxLst: [[501, '11111', 0, 0, 0, 4]] };
const vnDay = new Date(Date.now() + 7*3600000).toISOString().slice(0,10);
const seedAt = Date.now() - 60000;
globalThis.sessionStorage = { getItem: () => JSON.stringify({day: vnDay, sentAt: [], locks: [], retryCounts: [], exhausted: ['guild-blessing'], exhaustedAt: [['guild-blessing', seedAt]]}), setItem() {} };
globalThis._Sa = { getCfg: (n) => n === 'faction_boss_award'
  ? [[3, [100, 300, 900]]] : [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Co: { _Mo: { ins: { curLv: 100 } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [[1001, 1]], getOtherValue: () => 1 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [[7,0,1]], _wzn: {9:[9,0,1]} } },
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

test('remainingWork reports claimable guild rewards', () => {
  const ids = rewards.remainingWork().items
    .filter(x => x.state === 'actionable').map(x => x.id);
  for (const id of ['guild-ht:1', 'guild-dial:2', 'guild-box:501'])
    assert.ok(ids.includes(id), id + ' actionable for quest-first gate');
  const bl = rewards.remainingWork().items.find(x => x.id === 'guild-blessing');
  assert.ok(bl.deadlineMs > Date.now(), 'scenario: planner knows guild reward day-end vs big event');
  assert.equal(bl.nextAt, seedAt + 30*60*1000, 'scenario: exhausted blessing nextAt = defer end');
  const ld = rewards.remainingWork().items.find(x => x.id === 'lian-daily');
  assert.ok(ld && ld.deadlineMs > Date.now(), 'scenario: lilian daily deadline while farming');
  const ht = rewards.remainingWork().items.find(x => x.id === 'lian-daily');
  assert.ok(ht.nextAt > Date.now(), 'scenario: claim cooldown nextAt for planner');
  assert.equal(ht.durationMs, 5000, 'scenario: claim duration realistic, not 60s');
  assert.equal(ht.expectedValue, 10, 'scenario: claim EV for planner');
  assert.equal(ht.actionable, false, 'cooldown not actionable now');
  assert.ok(ht.slackMs > 0, 'slack before deadline');
  assert.equal(bl.actionable, false, 'exhausted not actionable');
  assert.ok(rewards.status().remaining.total > 0, 'status remaining count');
  assert.ok(rewards.status().remaining.unknown >= 1, 'status unknown count');
  assert.equal(rewards.status().health, 'warn', 'unknown work warns');
  assert.ok(rewards.status().remaining.urgentCount >= 0, 'urgent count');
  assert.ok(rewards.status().summaryLine.includes('warn'), 'summary line health');
  assert.ok(rewards.status().nextItem, 'next item present');
  assert.ok(rewards.status().summaryLine.includes('next='), 'summary next');
  assert.ok(rewards.status().remaining.evTotal > 0, 'ev total');
  assert.ok(rewards.status().summaryLine.includes('ev='), 'summary ev');
  assert.ok(rewards.status().remaining.durationTotalMs > 0, 'duration total');
  assert.ok(rewards.status().remaining.evPerHour > 0, 'ev per hour');
  assert.ok(rewards.status().remaining.coverage > 0.5, 'estimate coverage');
  assert.ok(rewards.status().remaining.deadlineCoverage > 0, 'deadline coverage');
  assert.ok(rewards.status().remaining.nextAtCoverage >= 0, 'nextAt coverage');
  assert.ok(rewards.status().remaining.rankCoverage > 0.5, 'rank coverage');
  assert.ok(rewards.status().remaining.actionableCoverage >= 0, 'actionable coverage');
  assert.ok(rewards.status().remaining.unknownCoverage >= 0, 'unknown coverage');
  assert.ok(rewards.status().remaining.excludedCoverage >= 0, 'excluded coverage');
  assert.ok(rewards.status().remaining.feasibleCoverage >= 0, 'feasible coverage');
  assert.ok(rewards.status().remaining.slackCoverage >= 0, 'slack coverage');
  assert.ok(rewards.status().remaining.urgentCoverage >= 0, 'urgent coverage');
  assert.ok(rewards.status().remaining.infeasibleCoverage >= 0, 'infeasible coverage');
  assert.ok(rewards.status().remaining.reasonCoverage >= 0, 'reason coverage');
  assert.ok(rewards.status().remaining.idCoverage >= 0, 'id coverage');
  assert.ok(rewards.status().remaining.stateCoverage >= 0, 'state coverage');
  assert.ok(rewards.status().remaining.labelCoverage >= 0, 'label coverage');
  assert.ok(rewards.status().remaining.sourceCoverage >= 0, 'source coverage');
  assert.ok(rewards.status().remaining.actorCoverage >= 0, 'actor coverage');
  assert.ok(rewards.status().remaining.atCoverage >= 0, 'at coverage');
  assert.ok(rewards.status().remaining.ttlCoverage >= 0, 'ttl coverage');
  assert.ok(rewards.status().remaining.enabledCoverage >= 0, 'enabled coverage');
  assert.ok(rewards.status().remaining.manualOffCoverage >= 0, 'manualOff coverage');
  assert.ok(rewards.status().remaining.qualityCoverage >= 0, 'quality coverage');
  assert.ok(rewards.status().remaining.unknownReasonCoverage >= 0, 'unknownReason coverage');
  assert.ok(rewards.status().remaining.itemsCoverage >= 0, 'items coverage');
  assert.ok(rewards.status().remaining.sliceCoverage >= 0, 'slice coverage');
  assert.ok(rewards.status().remaining.itemCoverage >= 0, 'item coverage');
  assert.ok(rewards.status().remaining.coverageScore >= 0, 'coverage score');
  assert.ok(rewards.status().remaining.coverageGrade, 'coverage grade');
  assert.ok(rewards.status().summaryLine.includes('cov='), 'summary cov');
  assert.ok(rewards.status().summaryLine.includes('grade='), 'summary grade');
  assert.ok(rewards.status().summaryLine.includes('evh='), 'summary evh');
  assert.ok(rewards.status().summaryLine.includes('dur='), 'summary dur');
  assert.ok(rewards.status().summaryLine.includes('slack='), 'summary slack');
  assert.ok(rewards.status().summaryLine.includes('inf='), 'summary inf');
  assert.ok(rewards.status().summaryLine.includes('exc='), 'summary exc');
  assert.ok(rewards.status().summaryLine.includes(' q='), 'summary q');
  assert.ok(rewards.status().summaryLine.includes(' ur='), 'summary ur');
  assert.ok(rewards.status().summaryLine.includes(' src='), 'summary src');
  assert.ok(rewards.status().summaryLine.includes(' ttl='), 'summary ttl');
  assert.ok(rewards.status().summaryLine.includes(' en='), 'summary en');
  assert.ok(rewards.status().summaryLine.includes(' mo='), 'summary mo');
  assert.ok(rewards.status().summaryLine.includes(' items='), 'summary items');
  assert.ok(rewards.status().summaryLine.includes(' icov='), 'summary icov');
  assert.ok(rewards.status().summaryLine.includes(' scov='), 'summary scov');
  assert.ok(rewards.status().summaryLine.includes(' dcov='), 'summary dcov');
  assert.ok(rewards.status().summaryLine.includes(' ncov='), 'summary ncov');
  assert.ok(rewards.status().summaryLine.includes(' rcov='), 'summary rcov');
  assert.ok(rewards.status().summaryLine.includes(' acov='), 'summary acov');
  assert.ok(rewards.status().summaryLine.includes(' ucov='), 'summary ucov');
  assert.ok(rewards.status().summaryLine.includes(' ecov='), 'summary ecov');
  assert.ok(rewards.status().summaryLine.includes(' fcov='), 'summary fcov');
  assert.ok(rewards.status().summaryLine.includes(' slcov='), 'summary slcov');
  assert.ok(rewards.status().summaryLine.includes(' urgcov='), 'summary urgcov');
  assert.ok(rewards.status().summaryLine.includes(' infcov='), 'summary infcov');
  assert.ok(rewards.status().summaryLine.includes(' reasoncov='), 'summary reasoncov');
  assert.ok(rewards.status().summaryLine.includes(' idcov='), 'summary idcov');
  assert.ok(rewards.status().summaryLine.includes(' statecov='), 'summary statecov');
  assert.ok(rewards.status().summaryLine.includes(' labelcov='), 'summary labelcov');
  assert.ok(rewards.status().summaryLine.includes(' srccov='), 'summary srccov');
  assert.ok(rewards.status().summaryLine.includes(' actorcov='), 'summary actorcov');
  assert.ok(rewards.status().summaryLine.includes(' atcov='), 'summary atcov');
  assert.ok(rewards.status().summaryLine.includes(' ttlcov='), 'summary ttlcov');
  assert.ok(rewards.status().summaryLine.includes(' encov='), 'summary encov');
  assert.ok(rewards.status().summaryLine.includes(' mocov='), 'summary mocov');
  assert.ok(rewards.status().summaryLine.includes(' qcov='), 'summary qcov');
  assert.ok(rewards.status().summaryLine.includes(' urcov='), 'summary urcov');
  assert.ok(rewards.status().summaryLine.includes(' itemscov='), 'summary itemscov');
  assert.ok(rewards.status().summaryLine.includes(' covbase='), 'summary covbase');
  assert.ok(rewards.status().summaryLine.includes(' health='), 'summary health');
  assert.ok(rewards.status().summaryLine.includes(' actor='), 'summary actor');
  assert.ok(rewards.status().summaryLine.includes(' at='), 'summary at');
  assert.ok(rewards.status().summaryLine.includes(' rsn='), 'summary rsn');
  assert.ok(rewards.status().summaryLine.includes(' err='), 'summary err');
  assert.ok(rewards.status().summaryLine.includes(' pend='), 'summary pend');
  assert.ok(rewards.status().summaryLine.includes(' enab='), 'summary enab');
  assert.ok(rewards.status().summaryLine.includes(' nxt='), 'summary nxt');
  assert.ok(rewards.status().summaryLine.includes(' rem='), 'summary rem');
  assert.ok(rewards.status().summaryLine.includes(' rw='), 'summary rw');
  assert.ok(rewards.status().summaryLine.includes(' hlth='), 'summary hlth');
  assert.ok(rewards.status().summaryLine.includes(' ver='), 'summary ver');
  assert.ok(rewards.status().summaryLine.includes(' lane='), 'summary lane');
  assert.ok(rewards.status().summaryLine.includes(' scope='), 'summary scope');
  assert.ok(rewards.status().summaryLine.includes(' mods='), 'summary mods');
  assert.ok(rewards.status().summaryLine.includes(' kind='), 'summary kind');
  assert.ok(rewards.status().summaryLine.includes(' fmt='), 'summary fmt');
  assert.ok(rewards.status().summaryLine.includes(' sep='), 'summary sep');
  assert.ok(rewards.status().summaryLine.includes(' end='), 'summary end');
  assert.ok(rewards.status().summaryLine.includes(' ok='), 'summary ok');
  assert.ok(rewards.status().summaryLine.includes(' live='), 'summary live');
  assert.ok(rewards.status().summaryLine.includes(' push='), 'summary push');
  assert.ok(rewards.status().summaryLine.includes(' spend='), 'summary spend');
  assert.ok(rewards.status().summaryLine.includes(' pair='), 'summary pair');
  assert.ok(rewards.status().summaryLine.includes(' alt='), 'summary alt');
  assert.ok(rewards.status().summaryLine.includes(' chat='), 'summary chat');
  assert.ok(rewards.status().summaryLine.includes(' admin='), 'summary admin');
  assert.ok(rewards.status().summaryLine.includes(' stranger='), 'summary stranger');
  assert.ok(rewards.status().summaryLine.includes(' kick='), 'summary kick');
  assert.ok(rewards.status().summaryLine.includes(' leave='), 'summary leave');
  assert.ok(rewards.status().summaryLine.includes(' yield='), 'summary yield');
  assert.ok(rewards.status().summaryLine.includes(' popup='), 'summary popup');
  assert.ok(rewards.status().summaryLine.includes(' room='), 'summary room');
  assert.ok(rewards.status().summaryLine.includes(' invite='), 'summary invite');
  assert.ok(rewards.status().summaryLine.includes(' accept='), 'summary accept');
  const ta = rewards.remainingWork().items.find(x => x.id === 'team-achievement:7');
  assert.ok(ta && ta.deadlineMs > Date.now(), 'scenario: team achievement deadline vs big event');
  const tt = rewards.remainingWork().items.find(x => x.id === 'team-task:9');
  assert.ok(tt && tt.deadlineMs > Date.now(), 'team task deadline');
  const lt = rewards.remainingWork().items.find(x => x.id === 'lian-task:1001');
  assert.ok(lt && lt.deadlineMs > Date.now(), 'lilian task deadline');
});

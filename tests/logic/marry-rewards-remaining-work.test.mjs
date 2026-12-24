/* Marry rewards (69) round 33, new client knowledge: season rank
 * reward gate is model.hasLastTimeReward() (red 432), claimed with
 * GetMarryArenaSeasonRankAward() (TXXt, no arg). No module claimed it.
 * Bounded: retry 60s, max 3 sends while gate stays true.
 * Missed season reward: all -> claimed.
 *   node --test tests/logic/marry-rewards-season-claim.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let seasonClaims = 0, hasSeason = true;
const model = { getWifeInfo: () => [1, 2], getSegAwdInfos: () => [[3]],
  getSegAwdState: () => 0, getDailyState: () => ({ seg: 9, state: 0 }),
  hasDailyAwd: () => true, hasLastTimeReward: () => hasSeason };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaSegAward() {}, GetMarryArenaDailyAward() {},
      GetMarryArenaSeasonRankAward: () => seasonClaims++ } } } },
};
globalThis.KVPV_MARRY_REWARDS = { _handoff: () => ({ actor: '11111', pending: { kind: 'rank', id: 3, key: '2026-12-20/rank/3', at: now }, sent: ['2026-12-20/daily/9'], exhaustedAt: [['2026-12-20/daily/9', now - 60000]] }), stop() {} };
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('remainingWork reports season reward actionable', () => {
  const rw = rewards.remainingWork();
  assert.equal(rw.quality, 'ok');
  const savedYo = globalThis._Ba._Yo; delete globalThis._Ba._Yo;
  assert.equal(rewards.remainingWork().quality, 'unknown', 'scenario: model missing not ok');
  globalThis._Ba._Yo = savedYo;
  const item = rw.items.find(x => x.id === 'marry-season');
  assert.ok(item, 'season item present');
  assert.equal(item.state, 'actionable');
  assert.equal(item.nextAt, null, 'season not sent yet while pending ACK');
  const daily = rw.items.find(x => x.id === 'marry-daily');
  assert.ok(daily, 'daily item present');
  assert.equal(daily.state, 'unknown', 'scenario: exhausted daily not actionable now');
  assert.equal(daily.nextAt, now - 60000 + 30*60*1000, 'exhausted nextAt = defer end');
  const pend = rw.items.find(x => x.id === 'marry-pending');
  assert.ok(pend && pend.nextAt === now + 30000, 'scenario: marry ACK wait nextAt');
  assert.equal(daily.durationMs, 5000, 'scenario: marry claim duration realistic');
  assert.equal(daily.expectedValue, 10, 'scenario: marry claim EV');
  assert.equal(daily.actionable, false, 'exhausted not actionable');
  assert.ok(daily.slackMs > 0, 'slack present');
  assert.ok(rewards.status().remaining.total > 0, 'status remaining');
  assert.ok(['ok','warn','bad'].includes(rewards.status().health), 'health verdict');
  assert.ok(rewards.status().summaryLine.startsWith('marry '), 'summary line');
  assert.ok(rewards.status().nextItem, 'next item');
  assert.ok(rewards.status().remaining.evTotal > 0, 'ev total');
  assert.ok(rewards.status().remaining.durationTotalMs > 0, 'duration total');
  assert.ok(rewards.status().remaining.evPerHour > 0, 'ev per hour');
  assert.ok(rewards.status().remaining.coverage > 0.5, 'coverage');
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
  const rankItem = rw.items.find(x => x.id === 'marry-rank:3');
  assert.ok(rankItem);
  assert.equal(daily.deadlineMs, RealDate.UTC(2026, 11, 20, 17, 0, 0), 'scenario: planner knows VN day-end deadline');
  const rank = rw.items.find(x => x.id === 'marry-rank:3');
  assert.equal(rank.deadlineMs, daily.deadlineMs, 'rank reward same day-end deadline');
});

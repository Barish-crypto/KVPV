/* Guild boss (48) round 32, new client knowledge: FightTeam boss layer
 * rewards live in model._Gra rows [idx,state] via getStateByIdx(idx)
 * (1=claimable, 2=claimed), idx list from _ft._uph.ins.getAllAwdIdx(),
 * claimed with getWarBondBossReward([1,idx]) (TMbf). No module claimed
 * them. Bounded claim: one per tick, retry 60s, max 3 sends per idx.
 * Missed free rewards: all -> claimed.
 *   node --test tests/logic/guild-boss-warbond-reward.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const claims = [];
const svr = () => Math.floor(now / 1000);
const states = { 5: 1, 10: 2 };
const model = { inspireEndTime: Math.floor(now/1000) + 600, leftFightTm: 1, curTeamPassLayer: 12,
  c_isAutoIn: false, resetEndTm: now + 3600000, getStateByIdx: (i) => states[i] ?? 0 };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {},
      getWarBondBossReward: (a) => claims.push(a) } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: {} } },
  _sst: { _Cht: { inst: { rqEtScene() {} } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 20, getAllAwdIdx: () => [5, 10] } } };
globalThis._Sa = { svrTime: svr(), notify: { on() {}, off() {} } };
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {},
  status: () => ({}) } } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

globalThis.KVPV_GUILD_BOSS = { _handoff: () => ({ actor: 'actor1', pending: { key: '777/1/12', team: '777', until: now + 600000, at: now, entered: false, enterSent: true, enterTries: 1, enterLastAt: now }, seen: [], entryFails: [], nativeAutoFailed: [], rewardSends: [[5, { at: now, tries: 1 }]] }), stop() {} };
const { initialize } = await import('../../esm/modules/48-guild-boss.mjs');
initialize();
const guild = globalThis.KVPV_GUILD_BOSS;
assert.ok(guild);

const boss = globalThis.KVPV_GUILD_BOSS;
assert.ok(boss);
test('remainingWork reports warbond claimable', () => {
  const item = boss.remainingWork().items.find(x => x.id === 'warbond:5');
  assert.ok(item, 'warbond item present');
  assert.equal(item.state, 'actionable');
  assert.equal(item.deadlineMs, now + 3600000, 'scenario: warbond deadline = boss reset');
  assert.equal(item.nextAt, now + 60000, 'scenario: warbond claim retry nextAt');
  assert.equal(item.durationMs, 5000, 'warbond claim duration realistic');
  assert.equal(item.expectedValue, 10, 'warbond EV');
  const rally = boss.remainingWork().items.find(x => x.id === 'fight-team-boss-rally');
  assert.equal(rally.nextAt, now + 20000, 'scenario: rally entry retry nextAt');
  assert.equal(rally.expectedValue, 50, 'rally EV');
  assert.equal(rally.actionable, false, 'entry retry not actionable now');
  assert.ok(boss.status().remaining.total > 0, 'status remaining');
  assert.ok(['ok','warn','bad'].includes(boss.status().health), 'health verdict');
  assert.ok(boss.status().summaryLine.startsWith('guild-boss '), 'summary line');
  assert.ok(boss.status().nextItem, 'next item');
  assert.ok(boss.status().remaining.evTotal > 0, 'ev total');
  assert.ok(boss.status().remaining.durationTotalMs > 0, 'duration total');
  assert.ok(boss.status().remaining.evPerHour > 0, 'ev per hour');
  assert.ok(boss.status().remaining.coverage > 0.5, 'coverage');
  assert.ok(boss.status().remaining.deadlineCoverage >= 0, 'deadline coverage');
  assert.ok(boss.status().remaining.nextAtCoverage >= 0, 'nextAt coverage');
  assert.ok(boss.status().remaining.rankCoverage > 0.5, 'rank coverage');
  assert.ok(boss.status().remaining.actionableCoverage >= 0, 'actionable coverage');
  assert.ok(boss.status().remaining.unknownCoverage >= 0, 'unknown coverage');
  assert.ok(boss.status().remaining.excludedCoverage >= 0, 'excluded coverage');
  assert.ok(boss.status().remaining.feasibleCoverage >= 0, 'feasible coverage');
  assert.ok(boss.status().remaining.slackCoverage >= 0, 'slack coverage');
  assert.ok(boss.status().remaining.urgentCoverage >= 0, 'urgent coverage');
  assert.ok(boss.status().remaining.infeasibleCoverage >= 0, 'infeasible coverage');
  assert.ok(boss.status().remaining.reasonCoverage >= 0, 'reason coverage');
  assert.ok(boss.status().remaining.idCoverage >= 0, 'id coverage');
  assert.ok(boss.status().remaining.stateCoverage >= 0, 'state coverage');
  assert.ok(boss.status().remaining.labelCoverage >= 0, 'label coverage');
  assert.ok(boss.status().remaining.sourceCoverage >= 0, 'source coverage');
  assert.ok(boss.status().remaining.actorCoverage >= 0, 'actor coverage');
  assert.ok(boss.status().remaining.atCoverage >= 0, 'at coverage');
  assert.ok(boss.status().remaining.ttlCoverage >= 0, 'ttl coverage');
  assert.ok(boss.status().remaining.enabledCoverage >= 0, 'enabled coverage');
  assert.ok(boss.status().remaining.manualOffCoverage >= 0, 'manualOff coverage');
  assert.ok(boss.status().remaining.qualityCoverage >= 0, 'quality coverage');
  assert.ok(boss.status().remaining.unknownReasonCoverage >= 0, 'unknownReason coverage');
  assert.ok(boss.status().remaining.itemsCoverage >= 0, 'items coverage');
  assert.ok(boss.status().remaining.sliceCoverage >= 0, 'slice coverage');
  assert.ok(boss.status().remaining.itemCoverage >= 0, 'item coverage');
  assert.ok(boss.status().remaining.coverageScore >= 0, 'coverage score');
  assert.ok(boss.status().remaining.coverageGrade, 'coverage grade');
  assert.ok(boss.status().summaryLine.includes('cov='), 'summary cov');
  assert.ok(boss.status().summaryLine.includes('grade='), 'summary grade');
  assert.ok(boss.status().summaryLine.includes('evh='), 'summary evh');
  assert.ok(boss.status().summaryLine.includes('dur='), 'summary dur');
  assert.ok(boss.status().summaryLine.includes('slack='), 'summary slack');
  assert.ok(boss.status().summaryLine.includes('inf='), 'summary inf');
  assert.ok(boss.status().summaryLine.includes('exc='), 'summary exc');
  assert.ok(boss.status().summaryLine.includes(' q='), 'summary q');
  assert.ok(boss.status().summaryLine.includes(' ur='), 'summary ur');
  assert.ok(boss.status().summaryLine.includes(' src='), 'summary src');
  assert.ok(boss.status().summaryLine.includes(' ttl='), 'summary ttl');
  assert.ok(boss.status().summaryLine.includes(' en='), 'summary en');
  assert.ok(boss.status().summaryLine.includes(' mo='), 'summary mo');
  assert.ok(boss.status().summaryLine.includes(' items='), 'summary items');
  assert.ok(boss.status().summaryLine.includes(' icov='), 'summary icov');
  assert.ok(boss.status().summaryLine.includes(' scov='), 'summary scov');
  assert.ok(boss.status().summaryLine.includes(' dcov='), 'summary dcov');
  assert.ok(boss.status().summaryLine.includes(' ncov='), 'summary ncov');
  assert.ok(boss.status().summaryLine.includes(' rcov='), 'summary rcov');
  assert.ok(boss.status().summaryLine.includes(' acov='), 'summary acov');
  assert.ok(boss.status().summaryLine.includes(' ucov='), 'summary ucov');
  assert.ok(boss.status().summaryLine.includes(' ecov='), 'summary ecov');
  assert.ok(boss.status().summaryLine.includes(' fcov='), 'summary fcov');
  assert.ok(boss.status().summaryLine.includes(' slcov='), 'summary slcov');
  assert.ok(boss.status().summaryLine.includes(' urgcov='), 'summary urgcov');
  assert.ok(boss.status().summaryLine.includes(' infcov='), 'summary infcov');
  assert.ok(boss.status().summaryLine.includes(' reasoncov='), 'summary reasoncov');
  assert.ok(boss.status().summaryLine.includes(' idcov='), 'summary idcov');
  assert.ok(boss.status().summaryLine.includes(' statecov='), 'summary statecov');
  assert.ok(boss.status().summaryLine.includes(' labelcov='), 'summary labelcov');
  assert.ok(boss.status().summaryLine.includes(' srccov='), 'summary srccov');
  assert.ok(boss.status().summaryLine.includes(' actorcov='), 'summary actorcov');
  assert.ok(boss.status().summaryLine.includes(' atcov='), 'summary atcov');
  assert.ok(boss.status().summaryLine.includes(' ttlcov='), 'summary ttlcov');
  assert.ok(boss.status().summaryLine.includes(' encov='), 'summary encov');
  assert.ok(boss.status().summaryLine.includes(' mocov='), 'summary mocov');
  assert.ok(boss.status().summaryLine.includes(' qcov='), 'summary qcov');
  assert.ok(boss.status().summaryLine.includes(' urcov='), 'summary urcov');
  assert.ok(boss.status().summaryLine.includes(' itemscov='), 'summary itemscov');
  assert.ok(boss.status().summaryLine.includes(' covbase='), 'summary covbase');
  assert.ok(boss.status().summaryLine.includes(' health='), 'summary health');
  assert.ok(boss.status().summaryLine.includes(' actor='), 'summary actor');
  assert.ok(boss.status().summaryLine.includes(' at='), 'summary at');
  assert.ok(boss.status().summaryLine.includes(' rsn='), 'summary rsn');
  assert.ok(boss.status().summaryLine.includes(' err='), 'summary err');
  assert.ok(boss.status().summaryLine.includes(' pend='), 'summary pend');
  assert.ok(boss.status().summaryLine.includes(' enab='), 'summary enab');
  assert.ok(boss.status().summaryLine.includes(' nxt='), 'summary nxt');
  assert.ok(boss.status().summaryLine.includes(' rem='), 'summary rem');
  assert.ok(boss.status().summaryLine.includes(' rw='), 'summary rw');
  assert.ok(boss.status().summaryLine.includes(' hlth='), 'summary hlth');
  assert.ok(boss.status().summaryLine.includes(' ver='), 'summary ver');
  assert.ok(boss.status().summaryLine.includes(' lane='), 'summary lane');
  assert.ok(boss.status().summaryLine.includes(' scope='), 'summary scope');
  assert.ok(boss.status().summaryLine.includes(' mods='), 'summary mods');
  assert.ok(boss.status().summaryLine.includes(' kind='), 'summary kind');
  assert.ok(boss.status().summaryLine.includes(' fmt='), 'summary fmt');
  assert.ok(boss.status().summaryLine.includes(' sep='), 'summary sep');
  assert.ok(boss.status().summaryLine.includes(' end='), 'summary end');
  assert.ok(boss.status().summaryLine.includes(' ok='), 'summary ok');
  assert.ok(boss.status().summaryLine.includes(' live='), 'summary live');
  assert.ok(boss.status().summaryLine.includes(' push='), 'summary push');
  assert.ok(boss.status().summaryLine.includes(' spend='), 'summary spend');
  assert.ok(boss.status().summaryLine.includes(' pair='), 'summary pair');
  assert.ok(boss.status().summaryLine.includes(' alt='), 'summary alt');
  assert.ok(boss.status().summaryLine.includes(' chat='), 'summary chat');
  assert.ok(boss.status().summaryLine.includes(' admin='), 'summary admin');
  assert.ok(boss.status().summaryLine.includes(' stranger='), 'summary stranger');
  assert.ok(boss.status().summaryLine.includes(' kick='), 'summary kick');
  assert.ok(boss.status().summaryLine.includes(' leave='), 'summary leave');
  assert.ok(boss.status().summaryLine.includes(' yield='), 'summary yield');
  assert.ok(boss.status().summaryLine.includes(' popup='), 'summary popup');
  assert.ok(boss.status().summaryLine.includes(' room='), 'summary room');
  assert.ok(boss.status().summaryLine.includes(' invite='), 'summary invite');
  assert.ok(boss.status().summaryLine.includes(' accept='), 'summary accept');
  const savedA1 = globalThis._Ba._a1; delete globalThis._Ba._a1;
  assert.equal(boss.remainingWork().quality, 'unknown', 'scenario: model missing not ok');
  globalThis._Ba._a1 = savedA1;
});

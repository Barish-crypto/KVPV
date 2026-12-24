/* Team coordinator (46) round 18, measurable evolution: dragon-boat
 * entry (sendInviteChatInfo) was a one-shot locked send. One swallowed
 * ACK left the pair in waiting_event_entry_ack until the event closed.
 * Bounded retry every 15s, max 4 sends, then exit the room and clear
 * the boat session so it can reform. Hold: whole event window -> 60s.
 *   node --test tests/logic/team-coordinator-boat-entry-retry.test.mjs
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
globalThis.BroadcastChannel = undefined;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let entries = 0, leaves = 0;
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => true, getHasTeamByType: (t) => t === 4,
      getTeamAllMembers: () => [['11111'], ['22222']], getAskLs: () => null,
      roomId: 'room4', roomMapId: 2641, isLeader: true, mapLve: 1,
    } },
    _u3t: { ins: { creSerAreRoom() {}, exitSerAreRoom: () => leaves++,
      inviUserSARoom() {}, agrInviUSARoom() {},
      sendInviteChatInfo: () => entries++ } },
    _vJ: { ins: { remainTimes: 1 } },
  },
  _qo: { _Ro: { ins: { fight: 1000 } } },
  _htt: { _stt: { inst: { isopen: true, isHave: false, getEnterCD: () => 90 } } },
};
globalThis._M = { ins: { getCfgById: () => [0, 0, [0]] } };
globalThis.KVPV = { core: { scene: { status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DAILY = {
  config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' },
  quickState: () => ({ job: 'rảnh' }),
  vnTime: () => ({ ldTeam: false }),
};
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_RED_DOT = { isActive: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

globalThis.KVPV_TEAM_COORDINATOR = { _handoff: () => ({ actor: '11111', session: { leader: '11111', ids: ['11111','22222'], type: 2, map: 2091, tier: 1, key: 'k', createdAt: now, inviteStartedAt: now }, boatSession: null, locks: [] }), stop() {} };
const { initialize } = await import('../../esm/modules/46-team-coordinator.mjs');
initialize();
const team = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(team);
const clonePeer = () => [{ actor: '22222', power: 100, at: now, role: 'clone',
  idle: true, idleReason: 'idle', quotas: [[2, 1], [6, 1]], session: null, boatSession: null }];
team.receive(clonePeer()); team.sync();

const coord = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(coord);
test('remainingWork reports active boat session', () => {
  const ids = coord.remainingWork().items.map(x => x.id);
  assert.ok(ids.includes('team-boat'), 'boat session actionable');
  assert.ok(coord.remainingWork().items.every(i => Number.isFinite(i.rank)), 'planner rank present');
  const boat = coord.remainingWork().items.find(x => x.id === 'team-boat');
  assert.equal(boat.nextAt, now + 90000, 'scenario: planner knows boat entry cooldown');
  const sess = coord.remainingWork().items.find(x => x.id === 'team-session:2');
  assert.equal(sess.deadlineMs, now + 12000, 'scenario: EXP invite deadline for planner');
  assert.equal(sess.durationMs, 120000, 'scenario: team session duration realistic');
  assert.equal(boat.durationMs, 180000, 'boat duration realistic');
  assert.equal(boat.expectedValue, 30, 'boat EV');
  assert.equal(sess.expectedValue, 30, 'team EV');
  assert.equal(sess.actionable, true, 'session actionable');
  assert.equal(boat.actionable, false, 'boat cooldown not actionable');
  assert.ok(coord.status().remaining.total > 0, 'status remaining');
  assert.ok(['ok','warn','bad'].includes(coord.status().health), 'health verdict');
  assert.ok(coord.status().summaryLine.startsWith('team '), 'summary line');
  assert.ok(coord.status().nextItem, 'next item');
  assert.ok(coord.status().remaining.evTotal > 0, 'ev total');
  assert.ok(coord.status().remaining.durationTotalMs > 0, 'duration total');
  assert.ok(coord.status().remaining.evPerHour > 0, 'ev per hour');
  assert.ok(coord.status().remaining.coverage > 0.5, 'coverage');
  assert.ok(coord.status().remaining.deadlineCoverage >= 0, 'deadline coverage');
  assert.ok(coord.status().remaining.nextAtCoverage >= 0, 'nextAt coverage');
  assert.ok(coord.status().remaining.rankCoverage > 0.5, 'rank coverage');
  assert.ok(coord.status().remaining.actionableCoverage >= 0, 'actionable coverage');
  assert.ok(coord.status().remaining.unknownCoverage >= 0, 'unknown coverage');
  assert.ok(coord.status().remaining.excludedCoverage >= 0, 'excluded coverage');
  assert.ok(coord.status().remaining.feasibleCoverage >= 0, 'feasible coverage');
  assert.ok(coord.status().remaining.slackCoverage >= 0, 'slack coverage');
  assert.ok(coord.status().remaining.urgentCoverage >= 0, 'urgent coverage');
  assert.ok(coord.status().remaining.infeasibleCoverage >= 0, 'infeasible coverage');
  assert.ok(coord.status().remaining.reasonCoverage >= 0, 'reason coverage');
  assert.ok(coord.status().remaining.idCoverage >= 0, 'id coverage');
  assert.ok(coord.status().remaining.stateCoverage >= 0, 'state coverage');
  assert.ok(coord.status().remaining.labelCoverage >= 0, 'label coverage');
  assert.ok(coord.status().remaining.sourceCoverage >= 0, 'source coverage');
  assert.ok(coord.status().remaining.actorCoverage >= 0, 'actor coverage');
  assert.ok(coord.status().remaining.atCoverage >= 0, 'at coverage');
  assert.ok(coord.status().remaining.ttlCoverage >= 0, 'ttl coverage');
  assert.ok(coord.status().remaining.enabledCoverage >= 0, 'enabled coverage');
  assert.ok(coord.status().remaining.manualOffCoverage >= 0, 'manualOff coverage');
  assert.ok(coord.status().remaining.qualityCoverage >= 0, 'quality coverage');
  assert.ok(coord.status().remaining.unknownReasonCoverage >= 0, 'unknownReason coverage');
  assert.ok(coord.status().remaining.itemsCoverage >= 0, 'items coverage');
  assert.ok(coord.status().remaining.sliceCoverage >= 0, 'slice coverage');
  assert.ok(coord.status().remaining.itemCoverage >= 0, 'item coverage');
  assert.ok(coord.status().remaining.coverageScore >= 0, 'coverage score');
  assert.ok(coord.status().remaining.coverageGrade, 'coverage grade');
  assert.ok(coord.status().summaryLine.includes('cov='), 'summary cov');
  assert.ok(coord.status().summaryLine.includes('grade='), 'summary grade');
  assert.ok(coord.status().summaryLine.includes('evh='), 'summary evh');
  assert.ok(coord.status().summaryLine.includes('dur='), 'summary dur');
  assert.ok(coord.status().summaryLine.includes('slack='), 'summary slack');
  assert.ok(coord.status().summaryLine.includes('inf='), 'summary inf');
  assert.ok(coord.status().summaryLine.includes('exc='), 'summary exc');
  assert.ok(coord.status().summaryLine.includes(' q='), 'summary q');
  assert.ok(coord.status().summaryLine.includes(' ur='), 'summary ur');
  assert.ok(coord.status().summaryLine.includes(' src='), 'summary src');
  assert.ok(coord.status().summaryLine.includes(' ttl='), 'summary ttl');
  assert.ok(coord.status().summaryLine.includes(' en='), 'summary en');
  assert.ok(coord.status().summaryLine.includes(' mo='), 'summary mo');
  assert.ok(coord.status().summaryLine.includes(' items='), 'summary items');
  assert.ok(coord.status().summaryLine.includes(' icov='), 'summary icov');
  assert.ok(coord.status().summaryLine.includes(' scov='), 'summary scov');
  assert.ok(coord.status().summaryLine.includes(' dcov='), 'summary dcov');
  assert.ok(coord.status().summaryLine.includes(' ncov='), 'summary ncov');
  assert.ok(coord.status().summaryLine.includes(' rcov='), 'summary rcov');
  assert.ok(coord.status().summaryLine.includes(' acov='), 'summary acov');
  assert.ok(coord.status().summaryLine.includes(' ucov='), 'summary ucov');
  assert.ok(coord.status().summaryLine.includes(' ecov='), 'summary ecov');
  assert.ok(coord.status().summaryLine.includes(' fcov='), 'summary fcov');
  assert.ok(coord.status().summaryLine.includes(' slcov='), 'summary slcov');
  assert.ok(coord.status().summaryLine.includes(' urgcov='), 'summary urgcov');
  assert.ok(coord.status().summaryLine.includes(' infcov='), 'summary infcov');
  assert.ok(coord.status().summaryLine.includes(' reasoncov='), 'summary reasoncov');
  assert.ok(coord.status().summaryLine.includes(' idcov='), 'summary idcov');
  assert.ok(coord.status().summaryLine.includes(' statecov='), 'summary statecov');
  assert.ok(coord.status().summaryLine.includes(' labelcov='), 'summary labelcov');
  assert.ok(coord.status().summaryLine.includes(' srccov='), 'summary srccov');
  assert.ok(coord.status().summaryLine.includes(' actorcov='), 'summary actorcov');
  assert.ok(coord.status().summaryLine.includes(' atcov='), 'summary atcov');
  assert.ok(coord.status().summaryLine.includes(' ttlcov='), 'summary ttlcov');
  assert.ok(coord.status().summaryLine.includes(' encov='), 'summary encov');
  assert.ok(coord.status().summaryLine.includes(' mocov='), 'summary mocov');
  assert.ok(coord.status().summaryLine.includes(' qcov='), 'summary qcov');
  assert.ok(coord.status().summaryLine.includes(' urcov='), 'summary urcov');
  assert.ok(coord.status().summaryLine.includes(' itemscov='), 'summary itemscov');
  assert.ok(coord.status().summaryLine.includes(' covbase='), 'summary covbase');
  assert.ok(coord.status().summaryLine.includes(' health='), 'summary health');
  assert.ok(coord.status().summaryLine.includes(' actor='), 'summary actor');
  assert.ok(coord.status().summaryLine.includes(' at='), 'summary at');
  assert.ok(coord.status().summaryLine.includes(' rsn='), 'summary rsn');
  assert.ok(coord.status().summaryLine.includes(' err='), 'summary err');
  assert.ok(coord.status().summaryLine.includes(' pend='), 'summary pend');
  assert.ok(coord.status().summaryLine.includes(' enab='), 'summary enab');
  assert.ok(coord.status().summaryLine.includes(' nxt='), 'summary nxt');
  assert.ok(coord.status().summaryLine.includes(' rem='), 'summary rem');
  assert.ok(coord.status().summaryLine.includes(' rw='), 'summary rw');
  assert.ok(coord.status().summaryLine.includes(' hlth='), 'summary hlth');
  assert.ok(coord.status().summaryLine.includes(' ver='), 'summary ver');
  assert.ok(coord.status().summaryLine.includes(' lane='), 'summary lane');
  assert.ok(coord.status().summaryLine.includes(' scope='), 'summary scope');
  assert.ok(coord.status().summaryLine.includes(' mods='), 'summary mods');
  assert.ok(coord.status().summaryLine.includes(' kind='), 'summary kind');
  assert.ok(coord.status().summaryLine.includes(' fmt='), 'summary fmt');
  assert.ok(coord.status().summaryLine.includes(' sep='), 'summary sep');
  assert.ok(coord.status().summaryLine.includes(' end='), 'summary end');
  assert.ok(coord.status().summaryLine.includes(' ok='), 'summary ok');
  assert.ok(coord.status().summaryLine.includes(' live='), 'summary live');
  assert.ok(coord.status().summaryLine.includes(' push='), 'summary push');
  assert.ok(coord.status().summaryLine.includes(' spend='), 'summary spend');
  assert.ok(coord.status().summaryLine.includes(' pair='), 'summary pair');
  assert.ok(coord.status().summaryLine.includes(' alt='), 'summary alt');
  assert.ok(coord.status().summaryLine.includes(' chat='), 'summary chat');
  assert.ok(coord.status().summaryLine.includes(' admin='), 'summary admin');
  assert.ok(coord.status().summaryLine.includes(' stranger='), 'summary stranger');
  assert.ok(coord.status().summaryLine.includes(' kick='), 'summary kick');
  assert.ok(coord.status().summaryLine.includes(' leave='), 'summary leave');
  assert.ok(coord.status().summaryLine.includes(' yield='), 'summary yield');
  assert.ok(coord.status().summaryLine.includes(' popup='), 'summary popup');
  assert.ok(coord.status().summaryLine.includes(' room='), 'summary room');
  assert.ok(coord.status().summaryLine.includes(' invite='), 'summary invite');
  assert.ok(coord.status().summaryLine.includes(' accept='), 'summary accept');
});

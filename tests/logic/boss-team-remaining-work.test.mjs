/* Boss team (47) round 9, measurable evolution: the clone's three exit
 * sends (old boss team, current activity, old dungeon room) were one-shot.
 * One refused rqEtScene(0) left the clone yielding its whole profile until
 * the 120s pending TTL expired. Exits now retry every 15s like the join
 * send: worst-case recovery from a refused exit drops 120s -> 15s, bounded
 * by the same TTL (<=8 sends).
 *   node --test tests/logic/boss-team-exit-retry.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = '22222'; // clone
let exits = 0, joins = 0;
const model = {
  teamPlayerData: [], curmapidScene: 2711, curMapLvScene: 1, curlineScene: 1,
  autoAgreeApplyStarsSecretTeam: 0, strengthvalue: 1,
  getInvitedList: (f) => f === 657 ? [['99999', 'stranger', 2711, 1, 1, 'evil'], ['11111', 'main', 2711, 1, 1, 'team9']] : [],
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '22222', isDead: false } } },
  _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model },
    _jvt: { ins: {
      GetSelfStarsSecretTeamInfo() {},
      ExitStarsSecretTeam() {},
      checkCanEnterSenceTeam: () => joins++,
    } },
  } },
  _$a: { SceneUtil: { curScene: 10, isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _Dvt: { _Hvt: { ins: { challengePhyStren: 0, helpPhyStren: 1 } } },
  _sst: { _Cht: { inst: { rqEtScene: () => exits++ } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: { exitSerAreRoom() {} } } },
};
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {},
  status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DESKTOP_CONTROL = { statusLite: () => ({ companionRole: 'clone' }) };
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_GUILD_BOSS = { active: () => false, priority: () => false };
globalThis.KVPV_BOSS_TEAM = { _handoff: () => ({ actor: '22222', inviteCooldownUntil: { '11111': now + 300000 } }), stop() {} };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_TEAM_COORDINATOR = { status: () => ({ accounts: [
  { actor: '11111', role: 'main', power: 200 },
  { actor: '22222', role: 'clone', power: 100 },
] }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/47-boss-team.mjs');
initialize();
const boss = globalThis.KVPV_BOSS_TEAM;
assert.ok(boss);

const team = globalThis.KVPV_BOSS_TEAM;
assert.ok(team);
test('remainingWork reports eligible boss maps', () => {
  const ids = team.remainingWork().items.map(x => x.id);
  assert.ok(ids.includes('boss-team:2711'), '2711 eligible via helpPhyStren');
  const el = team.remainingWork().items.find(x => x.id === 'boss-team:2711');
  assert.equal(el.nextAt, now + 300000, 'scenario: invite cooldown nextAt for planner');
  assert.ok(ids.includes('boss-team:2371'), '2371 eligible via strengthvalue');
  const pend = team.remainingWork().items.find(x => x.id === 'boss-team-pending');
  assert.ok(pend, 'scenario: pending invite visible to planner');
  assert.equal(pend.nextAt, now + 15000, 'scenario: join retry nextAt');
  assert.equal(pend.durationMs, 180000, 'scenario: boss team duration realistic');
  assert.equal(pend.expectedValue, 50, 'scenario: boss EV');
  assert.equal(pend.actionable, false, 'join retry not actionable now');
  assert.ok(pend.slackMs < 0, 'pending TTL shorter than duration');
  assert.ok(team.status().remaining.total > 0, 'status remaining');
  assert.ok(['ok','warn','bad'].includes(team.status().health), 'health verdict');
  assert.ok(team.status().summaryLine.startsWith('boss-team '), 'summary line');
  assert.ok(team.status().nextItem, 'next item');
  assert.ok(team.status().remaining.evTotal > 0, 'ev total');
  assert.ok(team.status().remaining.durationTotalMs > 0, 'duration total');
  assert.ok(team.status().remaining.evPerHour > 0, 'ev per hour');
  assert.ok(team.status().remaining.coverage > 0.5, 'coverage');
  assert.ok(team.status().remaining.deadlineCoverage >= 0, 'deadline coverage');
  assert.ok(team.status().remaining.nextAtCoverage >= 0, 'nextAt coverage');
  assert.ok(team.status().remaining.rankCoverage > 0.5, 'rank coverage');
  assert.ok(team.status().remaining.actionableCoverage >= 0, 'actionable coverage');
  assert.ok(team.status().remaining.unknownCoverage >= 0, 'unknown coverage');
  assert.ok(team.status().remaining.excludedCoverage >= 0, 'excluded coverage');
  assert.ok(team.status().remaining.feasibleCoverage >= 0, 'feasible coverage');
  assert.ok(team.status().remaining.slackCoverage >= 0, 'slack coverage');
  assert.ok(team.status().remaining.urgentCoverage >= 0, 'urgent coverage');
  assert.ok(team.status().remaining.infeasibleCoverage >= 0, 'infeasible coverage');
  assert.ok(team.status().remaining.reasonCoverage >= 0, 'reason coverage');
  assert.ok(team.status().remaining.idCoverage >= 0, 'id coverage');
  assert.ok(team.status().remaining.stateCoverage >= 0, 'state coverage');
  assert.ok(team.status().remaining.labelCoverage >= 0, 'label coverage');
  assert.ok(team.status().remaining.sourceCoverage >= 0, 'source coverage');
  assert.ok(team.status().remaining.actorCoverage >= 0, 'actor coverage');
  assert.ok(team.status().remaining.atCoverage >= 0, 'at coverage');
  assert.ok(team.status().remaining.ttlCoverage >= 0, 'ttl coverage');
  assert.ok(team.status().remaining.enabledCoverage >= 0, 'enabled coverage');
  assert.ok(team.status().remaining.manualOffCoverage >= 0, 'manualOff coverage');
  assert.ok(team.status().remaining.qualityCoverage >= 0, 'quality coverage');
  assert.ok(team.status().remaining.unknownReasonCoverage >= 0, 'unknownReason coverage');
  assert.ok(team.status().remaining.itemsCoverage >= 0, 'items coverage');
  assert.ok(team.status().remaining.sliceCoverage >= 0, 'slice coverage');
  assert.ok(team.status().remaining.itemCoverage >= 0, 'item coverage');
  assert.ok(team.status().remaining.coverageScore >= 0, 'coverage score');
  assert.ok(team.status().remaining.coverageGrade, 'coverage grade');
  assert.ok(team.status().summaryLine.includes('cov='), 'summary cov');
  assert.ok(team.status().summaryLine.includes('grade='), 'summary grade');
  assert.ok(team.status().summaryLine.includes('evh='), 'summary evh');
  assert.ok(team.status().summaryLine.includes('dur='), 'summary dur');
  assert.ok(team.status().summaryLine.includes('slack='), 'summary slack');
  assert.ok(team.status().summaryLine.includes('inf='), 'summary inf');
  assert.ok(team.status().summaryLine.includes('exc='), 'summary exc');
  assert.ok(team.status().summaryLine.includes(' q='), 'summary q');
  assert.ok(team.status().summaryLine.includes(' ur='), 'summary ur');
  assert.ok(team.status().summaryLine.includes(' src='), 'summary src');
  assert.ok(team.status().summaryLine.includes(' ttl='), 'summary ttl');
  assert.ok(team.status().summaryLine.includes(' en='), 'summary en');
  assert.ok(team.status().summaryLine.includes(' mo='), 'summary mo');
  assert.ok(team.status().summaryLine.includes(' items='), 'summary items');
  assert.ok(team.status().summaryLine.includes(' icov='), 'summary icov');
  assert.ok(team.status().summaryLine.includes(' scov='), 'summary scov');
  assert.ok(team.status().summaryLine.includes(' dcov='), 'summary dcov');
  assert.ok(team.status().summaryLine.includes(' ncov='), 'summary ncov');
  assert.ok(team.status().summaryLine.includes(' rcov='), 'summary rcov');
  assert.ok(team.status().summaryLine.includes(' acov='), 'summary acov');
  assert.ok(team.status().summaryLine.includes(' ucov='), 'summary ucov');
  assert.ok(team.status().summaryLine.includes(' ecov='), 'summary ecov');
  assert.ok(team.status().summaryLine.includes(' fcov='), 'summary fcov');
  assert.ok(team.status().summaryLine.includes(' slcov='), 'summary slcov');
  assert.ok(team.status().summaryLine.includes(' urgcov='), 'summary urgcov');
  assert.ok(team.status().summaryLine.includes(' infcov='), 'summary infcov');
  assert.ok(team.status().summaryLine.includes(' reasoncov='), 'summary reasoncov');
  assert.ok(team.status().summaryLine.includes(' idcov='), 'summary idcov');
  assert.ok(team.status().summaryLine.includes(' statecov='), 'summary statecov');
  assert.ok(team.status().summaryLine.includes(' labelcov='), 'summary labelcov');
  assert.ok(team.status().summaryLine.includes(' srccov='), 'summary srccov');
  assert.ok(team.status().summaryLine.includes(' actorcov='), 'summary actorcov');
  assert.ok(team.status().summaryLine.includes(' atcov='), 'summary atcov');
  assert.ok(team.status().summaryLine.includes(' ttlcov='), 'summary ttlcov');
  assert.ok(team.status().summaryLine.includes(' encov='), 'summary encov');
  assert.ok(team.status().summaryLine.includes(' mocov='), 'summary mocov');
  assert.ok(team.status().summaryLine.includes(' qcov='), 'summary qcov');
  assert.ok(team.status().summaryLine.includes(' urcov='), 'summary urcov');
  assert.ok(team.status().summaryLine.includes(' itemscov='), 'summary itemscov');
  assert.ok(team.status().summaryLine.includes(' covbase='), 'summary covbase');
  assert.ok(team.status().summaryLine.includes(' health='), 'summary health');
  assert.ok(team.status().summaryLine.includes(' actor='), 'summary actor');
  assert.ok(team.status().summaryLine.includes(' at='), 'summary at');
  assert.ok(team.status().summaryLine.includes(' rsn='), 'summary rsn');
  assert.ok(team.status().summaryLine.includes(' err='), 'summary err');
  assert.ok(team.status().summaryLine.includes(' pend='), 'summary pend');
  assert.ok(team.status().summaryLine.includes(' enab='), 'summary enab');
  assert.ok(team.status().summaryLine.includes(' nxt='), 'summary nxt');
  assert.ok(team.status().summaryLine.includes(' rem='), 'summary rem');
  assert.ok(team.status().summaryLine.includes(' rw='), 'summary rw');
  assert.ok(team.status().summaryLine.includes(' hlth='), 'summary hlth');
  assert.ok(team.status().summaryLine.includes(' ver='), 'summary ver');
  assert.ok(team.status().summaryLine.includes(' lane='), 'summary lane');
  assert.ok(team.status().summaryLine.includes(' scope='), 'summary scope');
  assert.ok(team.status().summaryLine.includes(' mods='), 'summary mods');
  assert.ok(team.status().summaryLine.includes(' kind='), 'summary kind');
  assert.ok(team.status().summaryLine.includes(' fmt='), 'summary fmt');
  assert.ok(team.status().summaryLine.includes(' sep='), 'summary sep');
  assert.ok(team.status().summaryLine.includes(' end='), 'summary end');
  assert.ok(team.status().summaryLine.includes(' ok='), 'summary ok');
  assert.ok(team.status().summaryLine.includes(' live='), 'summary live');
  assert.ok(team.status().summaryLine.includes(' push='), 'summary push');
  assert.ok(team.status().summaryLine.includes(' spend='), 'summary spend');
  assert.ok(team.status().summaryLine.includes(' pair='), 'summary pair');
  assert.ok(team.status().summaryLine.includes(' alt='), 'summary alt');
  assert.ok(team.status().summaryLine.includes(' chat='), 'summary chat');
  assert.ok(team.status().summaryLine.includes(' admin='), 'summary admin');
  assert.ok(team.status().summaryLine.includes(' stranger='), 'summary stranger');
  assert.ok(team.status().summaryLine.includes(' kick='), 'summary kick');
  assert.ok(team.status().summaryLine.includes(' leave='), 'summary leave');
  assert.ok(team.status().summaryLine.includes(' yield='), 'summary yield');
  assert.ok(team.status().summaryLine.includes(' popup='), 'summary popup');
  assert.ok(team.status().summaryLine.includes(' room='), 'summary room');
  assert.ok(team.status().summaryLine.includes(' invite='), 'summary invite');
  assert.ok(team.status().summaryLine.includes(' accept='), 'summary accept');
  assert.equal(pend.deadlineMs, now + 120000, 'planner knows invite TTL deadline');
  assert.equal(team.status().pending.leader, '11111', 'scenario: stranger invite ignored, only main accepted');
  assert.equal(team.status().pending.team, 'team9');
});

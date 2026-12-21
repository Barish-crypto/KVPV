/* Team coordinator (46) round 23, measurable evolution: after the EXP
 * clone-invite deadline, the abort exit was one-shot. A refused
 * exitSerAreRoom left the leader in the dead room with the session held
 * forever. Abort exit now retries every 15s, max 6 sends, then clears
 * the session. Dead-session hold: unbounded -> 90s.
 *   node --test tests/logic/team-coordinator-exp-abort-exit-retry.test.mjs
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
let leaves = 0;
globalThis.KVPV_TEAM_COORDINATOR = {
  _handoff: () => ({
    actor: '11111',
    session: { leader: '11111', ids: ['11111', '22222'], type: 2, map: 2091,
      tier: 1, key: '2026-12-20/2/11111,22222/1', createdAt: now - 20000,
      inviteStartedAt: now - 13000, abortSent: false, matching: false },
    boatSession: null, locks: [], seenBattle: false, joinedRoom: null,
    expFailUntil: 0,
  }),
  stop() {},
};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => true, getHasTeamByType: (t) => t === 2,
      getTeamAllMembers: () => [['11111']], getAskLs: () => null,
      roomId: 'room9', roomMapId: 2091, isLeader: true, mapLve: 1,
    } },
    _u3t: { ins: { creSerAreRoom() {}, exitSerAreRoom: () => leaves++,
      inviUserSARoom() {}, agrInviUSARoom() {}, getApplyList() {} } },
    _vJ: { ins: { remainTimes: 1 } },
  },
  _qo: { _Ro: { ins: { fight: 1000 } } },
  _htt: { _stt: { inst: { isopen: false, isHave: false } } },
};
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

const { initialize } = await import('../../esm/modules/46-team-coordinator.mjs');
initialize();
const team = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(team);

test('refused EXP abort exit retries bounded, then session clears', () => {
  assert.equal(leaves, 1, 'abort exit sent on init tick');
  now += 5000; team.sync();
  assert.equal(leaves, 1, 'no spam inside retry interval');
  for (let i = 0; i < 5; i++) { now += 15000; team.sync(); }
  assert.equal(leaves, 6, 'six bounded abort exits');
  now += 15000; team.sync();
  assert.equal(team.status().session, null, 'dead session cleared at 90s');
  assert.equal(team.status().reason, 'exp_abort_exit_timeout_cleared');
});

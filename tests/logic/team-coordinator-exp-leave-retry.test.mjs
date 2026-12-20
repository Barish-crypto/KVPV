/* Team coordinator (46) round 12, measurable evolution: after an EXP
 * battle, leaving the completed room was a one-shot send() behind a lock.
 * One refused exitSerAreRoom kept the dead session forever (reason
 * waiting_completed_room_exit), so no new EXP attempt could ever start.
 * Bounded retry: every 15s, max 6 sends, then clear the session.
 * Worst-case dead-session hold drops from unbounded to 90s.
 *   node --test tests/logic/team-coordinator-exp-leave-retry.test.mjs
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
      tier: 1, key: '2026-12-20/2/11111,22222/1', createdAt: now, matching: false },
    boatSession: null, locks: [], seenBattle: true, joinedRoom: 'room9',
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
      getTeamAllMembers: () => [['11111'], ['22222']], getAskLs: () => null,
      roomId: 'room9', isLeader: true, mapLve: 1,
    } },
    _u3t: { ins: { creSerAreRoom() {}, exitSerAreRoom: () => leaves++,
      inviUserSARoom() {}, agrInviUSARoom() {} } },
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

test('refused completed-room leave retries bounded, then session clears', () => {
  assert.equal(leaves, 1, 'first leave sent on init tick');
  now += 5000; team.sync();
  assert.equal(leaves, 1, 'no spam inside retry interval');
  for (let i = 0; i < 5; i++) { now += 15000; team.sync(); }
  assert.equal(leaves, 6, 'six bounded sends');
  assert.ok(team.status().session, 'session held during bounded retries');
  now += 15000; team.sync();
  assert.equal(team.status().session, null, 'dead session cleared at 90s, not forever');
  assert.equal(team.status().reason, 'completed_room_exit_timeout_cleared');
});

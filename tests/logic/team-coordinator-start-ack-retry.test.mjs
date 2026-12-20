/* Team coordinator (46) round 13, measurable evolution: the start hook
 * locked startTeamBossCopy after one native send, so a swallowed start ACK
 * left the leader in waiting_start_ack forever with a full exact roster.
 * Native start now retries every 15s and the session aborts at 60s
 * (exit room + clear + cooldown). Session hold: unbounded -> 60s,
 * native sends bounded at 4.
 *   node --test tests/logic/team-coordinator-start-ack-retry.test.mjs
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
globalThis.BroadcastChannel = class { postMessage() {} close() {} };
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let starts = 0, leaves = 0;
globalThis.KVPV_TEAM_COORDINATOR = {
  _handoff: () => ({
    actor: '11111',
    session: { leader: '11111', ids: ['11111', '22222', '33333', '44444'],
      type: 2, map: 2091, tier: 1, key: '2026-12-20/2/11111,22222,33333,44444/1',
      createdAt: now, matching: true, matchingAt: now },
    boatSession: null, locks: [], seenBattle: false, joinedRoom: 'room9',
    expFailUntil: 0,
  }),
  stop() {},
};
globalThis.localStorage = { getItem: () => null, setItem() {} };
class Rooms {
  creSerAreRoom() {}
  exitSerAreRoom() { leaves++; }
  inviUserSARoom() {}
  agrInviUSARoom() {}
  startTeamBossCopy() { starts++; }
}
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => true, getHasTeamByType: (t) => t === 2,
      getTeamAllMembers: () => [['11111'], ['22222'], ['33333'], ['44444']],
      getAskLs: () => null, roomId: 'room9', roomMapId: 2091,
      isLeader: true, mapLve: 1,
    } },
    _u3t: { ins: new Rooms() },
    _vJ: { ins: { remainTimes: 1, autoStart: true } },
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

test('swallowed start ACK retries native start, then aborts at 60s', () => {
  assert.equal(starts, 1, 'first native start on init tick');
  for (let i = 0; i < 5; i++) { now += 1000; team.sync(); }
  assert.equal(starts, 1, 'no per-tick native spam');
  now += 10000; team.sync();
  assert.equal(starts, 2, 'native start retries at 15s');
  now += 15000; team.sync();
  now += 15000; team.sync();
  assert.equal(starts, 4, 'four bounded native sends');
  assert.ok(team.status().session, 'session held during bounded retries');
  now += 15000; team.sync();
  assert.equal(team.status().session, null, 'session aborted at 60s, not forever');
  assert.equal(team.status().reason, 'start_ack_timeout_closed');
  assert.ok(leaves >= 1, 'room exit sent on abort');
  assert.ok(team.status().expCooldownMs > 0, 'cooldown before next attempt');
});

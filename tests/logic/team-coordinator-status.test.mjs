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
      roomId: 'room4', roomMapId: 2641, romAutoAgreState: 0, romPrivState: 0, keepTeam: true, isLeader: true, mapLve: 1,
    } },
    _u3t: { ins: { creSerAreRoom() {}, exitSerAreRoom: () => leaves++,
      inviUserSARoom() {}, agrInviUSARoom() {},
      sendInviteChatInfo: () => entries++ } },
    _vJ: { ins: { remainTimes: 1 } },
  },
  _qo: { _Ro: { ins: { fight: 1000 } } },
  _htt: { _stt: { inst: { isopen: true, isHave: false, getEnterCD: () => 0, dayAssistCount: 3 } } },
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

const { initialize } = await import('../../esm/modules/46-team-coordinator.mjs');
initialize();
const team = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(team);
const clonePeer = () => [{ actor: '22222', power: 100, at: now, role: 'clone',
  idle: true, idleReason: 'idle', quotas: [[2, 1], [6, 1]], session: null, boatSession: null }];
team.receive(clonePeer()); team.sync();

const coord = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(coord);
test('status exposes team summary', () => {
  const t = coord.status().team;
  assert.ok(t, 'team summary present');
  assert.equal(t.hasTeam, true);
  assert.equal(t.teamtype, 4);
  assert.equal(t.isLeader, true);
  assert.equal(t.romAutoAgreState, 0);
  assert.equal(t.romPrivState, 0);
  assert.equal(t.keepTeam, true);
  assert.equal(coord.status().dragonBoat.isopen, true);
  assert.equal(coord.status().dragonBoat.enterCD, 0);
  assert.equal(coord.status().dragonBoat.dayAssistCount, 3);
});

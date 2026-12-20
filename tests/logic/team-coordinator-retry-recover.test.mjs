/* Team coordinator (46): sendRetry budgets were permanent per day-key.
 * Six swallowed Lanh Dia room-create sends meant no team for the rest of
 * the window, and a hot reload reset actionAttempts while the carried
 * locks still held attempt/1, wedging every retry until F5. Budgets now
 * recover after a cooldown under a new generation, and handoff carries
 * the attempt state.
 *   node --test tests/logic/team-coordinator-retry-recover.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 5, 25, 0); // 12:25 VN, ldTeam window
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.BroadcastChannel = undefined; // Node's keeps the test process alive
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let creates = 0;
const store = new Map([['kvpv.lanhdia.pair', JSON.stringify({ main: '11111', clone: '22222' })]]);
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => false, getHasTeamByType: () => false,
      getTeamAllMembers: () => [], getAskLs: () => null, roomId: 0,
    } },
    _u3t: { ins: { creSerAreRoom: () => creates++, exitSerAreRoom() {},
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
  vnTime: () => ({ ldTeam: true }),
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

test('lanh dia create budget recovers after cooldown', () => {
  assert.equal(creates, 1, 'first create on init tick');
  for (let i = 0; i < 5; i++) { now += 1500; team.sync(); }
  assert.equal(creates, 6, 'six bounded attempts');
  now += 1500; team.sync();
  assert.equal(creates, 6, 'no send inside the cooldown');
  assert.match(team.status().lanhDia.reason, /timeout/);
  now += 120000; team.sync();
  assert.equal(creates, 7, 'self-recovers, team can still form in window');
});

test('handoff carries attempt state so reload cannot wedge on locks', () => {
  const h = team._handoff();
  assert.ok(h.actionAttempts && Object.keys(h.actionAttempts).length >= 1);
  assert.ok(h.actionGen && Object.values(h.actionGen).some((g) => g >= 1),
    'generation advanced after cooldown reset');
});

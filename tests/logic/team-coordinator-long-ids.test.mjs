/* Team coordinator (46): pair config accepted 5-25 digit actor ids, but
 * members()/observe() filtered to 5-20 digits. A long (cross-server style)
 * clone id was valid in config yet invisible in the roster, so the leader
 * invited forever and team_ready never fired. One id shape everywhere:
 * /^[1-9]\d{4,24}$/ (same as 47 boss-team rows).
 *   node --test tests/logic/team-coordinator-long-ids.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 20, 5, 25, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

const MAIN = '1'.repeat(21), CLONE = '2'.repeat(21);
globalThis.window = globalThis;
globalThis.BroadcastChannel = undefined;
globalThis.__KVPV_OWN_ACTOR_ID = MAIN;
let invites = 0;
const store = new Map([['kvpv.lanhdia.pair', JSON.stringify({ main: MAIN, clone: CLONE })]]);
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: MAIN, isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => true, getHasTeamByType: (t) => t === 1,
      getTeamAllMembers: () => [[MAIN], [CLONE]], getAskLs: () => null, roomId: 9,
    } },
    _u3t: { ins: { creSerAreRoom() {}, exitSerAreRoom() {},
      inviUserSARoom: () => invites++, agrInviUSARoom() {} } },
    _vJ: { ins: { remainTimes: 1 } },
  },
  _qo: { _Ro: { ins: { fight: 1000 } } },
  _htt: { _stt: { inst: { isopen: false, isHave: false } } },
};
globalThis.KVPV = { core: { scene: { status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DAILY = {
  config: { tinhThanMainId: MAIN, tinhThanCloneId: CLONE },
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

test('21-digit clone is seen in roster, team_ready, no invite spam', () => {
  assert.equal(team.status().lanhDia.reason, 'team_ready');
  assert.equal(invites, 0);
});

test('observe accepts a 21-digit peer, rejects leading-zero id', () => {
  team.receive([{ actor: CLONE, power: 1000, quotas: [], role: 'clone', at: now }]);
  assert.ok(team.status().accounts.some((p) => p.actor === CLONE));
  team.receive([{ actor: '0'.repeat(21), power: 1000, quotas: [], at: now }]);
  assert.ok(!team.status().accounts.some((p) => p.actor === '0'.repeat(21)));
});

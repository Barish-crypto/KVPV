/* Boss team (47): four unanswered CreateStarsSecretTeam sends used to be
 * final for that scene/map/level/line key (`create_ack_timeout_no_retry`
 * forever), and a hot reload reset createAttempts while the carried locks
 * still held `key/create/1`, so the leader could never create again until
 * F5. Leader invitations to the clone also repeated every 15s without a cap
 * while the leader stood on the boss map.
 *   node --test tests/logic/boss-team-create-recover.test.mjs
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
let creates = 0, invites = [];
const model = {
  teamPlayerData: [], curmapidScene: 2711, curMapLvScene: 1, curlineScene: 1,
  autoAgreeApplyStarsSecretTeam: 0, strengthvalue: 1,
  getInvitedList: () => [],
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
  _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model },
    _jvt: { ins: {
      CreateStarsSecretTeam: () => creates++,
      GetSelfStarsSecretTeamInfo() {},
      InviteOutMapUserJoinTeam: (id) => invites.push(id),
      setAutoAgreeApplyStarsSecretTeam() {},
    } },
  } },
  _$a: { SceneUtil: { curScene: 55, isCommonScene: false }, _yo: { ins: { isInMission: true } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _Dvt: { _Hvt: { ins: { challengePhyStren: 1 } } },
};
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, status: () => ({}) } } };
globalThis.KVPV_DESKTOP_CONTROL = { statusLite: () => ({ companionRole: 'main' }) };
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_GUILD_BOSS = { active: () => false, priority: () => false };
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

test('create retries are bounded, then recover after a cooldown', () => {
  assert.equal(creates, 1, 'first create sent on init tick');
  for (let i = 0; i < 3; i++) { now += 15000; boss.sync(); }
  assert.equal(creates, 4, 'four bounded attempts');
  now += 15000; boss.sync();
  assert.equal(creates, 4, 'no fifth send inside the cooldown');
  assert.equal(boss.status().reason, 'create_ack_timeout_cooldown');
  now += 300000; boss.sync();
  assert.equal(creates, 5, 'self-recovers after the cooldown, no F5 needed');
  assert.equal(boss._handoff().createKey, '55/2711/1/1', 'create state carried for reload');
});

test('clone invitations are capped, then resume after a cooldown', () => {
  model.teamPlayerData = [['11111', '', '', '', '', '', '', 1]]; // leader row
  boss.sync();
  assert.deepEqual(invites, [22222], 'first invitation sent');
  for (let i = 0; i < 12; i++) { now += 15000; boss.sync(); }
  assert.equal(invites.length, 8, 'invitations stop at the cap');
  assert.equal(boss.status().reason, 'clone_invitation_cooldown');
  now += 300000; boss.sync();
  assert.equal(invites.length, 9, 'invitations resume after the cooldown');
});

test('handoff carries create/invite state so reload cannot wedge on locks', () => {
  const h = boss._handoff();
  assert.ok(Number.isInteger(h.createGen) && h.createGen >= 1, 'create generation carried');
  assert.ok(h.inviteCounts && h.inviteCounts['22222'] >= 1, 'invite counts carried');
});

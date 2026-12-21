/* Boss team (47) round 22, measurable evolution: when the roster
 * completed, inviteCounts/cooldown were cleared but inviteAt was not,
 * so if the clone dropped right after joining, the re-invite was
 * blocked up to 15s by the stale invite timestamp.
 * Re-invite delay after clone drop: up to 15s -> 0s.
 *   node --test tests/logic/boss-team-reinvite-after-complete.test.mjs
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
let invites = 0;
const model = {
  teamPlayerData: [['11111', '', '', '', '', '', '', 1]],
  curmapidScene: 2711, curMapLvScene: 1, curlineScene: 1,
  autoAgreeApplyStarsSecretTeam: 0, strengthvalue: 1,
  getInvitedList: () => [],
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
  _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model },
    _jvt: { ins: {
      CreateStarsSecretTeam() {}, GetSelfStarsSecretTeamInfo() {},
      InviteOutMapUserJoinTeam: () => invites++,
      setAutoAgreeApplyStarsSecretTeam() {}, ExitStarsSecretTeam() {},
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

test('clone drop right after joining re-invites immediately', () => {
  assert.equal(invites, 1, 'clone invited on init tick');
  model.teamPlayerData = [['11111', '', '', '', '', '', '', 1], ['22222']];
  now += 2000; boss.sync();
  assert.equal(boss.status().reason, 'private_boss_team_complete');
  model.teamPlayerData = [['11111', '', '', '', '', '', '', 1]];
  now += 1000; boss.sync();
  assert.equal(invites, 2, 're-invite sent immediately, no stale 15s block');
});

/* Boss team (47) round 14, measurable evolution: disabling auto-agree
 * (private team) was a one-shot locked call. One swallowed ACK left
 * autoAgree=1 and the leader in waiting_private_team_setting forever,
 * never inviting the clone. Bounded retry every 15s, max 4 sends, then
 * exit the public team so a fresh private one can be created.
 * Worst-case leader hold: unbounded -> 60s. Invites never sent while
 * the team is still public (stranger auto-join safety).
 *   node --test tests/logic/boss-team-private-setting-retry.test.mjs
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
let settings = 0, exits = 0, invites = 0;
const model = {
  teamPlayerData: [['11111', '', '', '', '', '', '', 1]],
  curmapidScene: 2711, curMapLvScene: 1, curlineScene: 1,
  autoAgreeApplyStarsSecretTeam: 1, strengthvalue: 1,
  getInvitedList: () => [],
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
  _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model },
    _jvt: { ins: {
      CreateStarsSecretTeam() {},
      GetSelfStarsSecretTeamInfo() {},
      InviteOutMapUserJoinTeam: () => invites++,
      setAutoAgreeApplyStarsSecretTeam: () => settings++, // ACK never lands
      ExitStarsSecretTeam: () => exits++,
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

test('swallowed private-setting ACK retries bounded, then exits public team', () => {
  assert.equal(settings, 1, 'first setting send on init tick');
  now += 5000; boss.sync();
  assert.equal(settings, 1, 'no spam inside retry interval');
  for (let i = 0; i < 3; i++) { now += 15000; boss.sync(); }
  assert.equal(settings, 4, 'four bounded sends');
  assert.equal(invites, 0, 'clone never invited while team is public');
  now += 15000; boss.sync();
  assert.equal(exits, 1, 'public team exited at 60s, not held forever');
  assert.equal(boss.status().reason, 'private_setting_ack_timeout_exit');
});

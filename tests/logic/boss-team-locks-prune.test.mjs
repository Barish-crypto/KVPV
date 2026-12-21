/* Boss team (47) round 26, measurable evolution: call() locks
 * accumulated forever (create generations, accept keys per team) in a
 * long-lived tab and travelled in handoff. Locks now prune oldest
 * past 128. Lock entries: unbounded -> <=129.
 *   node --test tests/logic/boss-team-locks-prune.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
globalThis.KVPV_BOSS_TEAM = {
  _handoff: () => ({ actor: '11111',
    locks: Array.from({ length: 200 }, (_, i) => 'old/' + i),
    pending: null, leader: null, roster: [], saved: null,
    inviteAt: {}, inviteCounts: {}, inviteCooldownUntil: {},
    createKey: '', createAttempts: 0, createAt: 0, createGen: 0,
    privateKey: '', privateAt: 0, privateTries: 0 }),
  stop() {},
};
const model = { teamPlayerData: [], curmapidScene: 0, curMapLvScene: 0,
  curlineScene: 0, autoAgreeApplyStarsSecretTeam: 0, strengthvalue: 0,
  getInvitedList: () => [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
  _MT: { the_secret_of_the_stars: { _Gvt: { instance: model },
    _jvt: { ins: { CreateStarsSecretTeam() {}, GetSelfStarsSecretTeamInfo() {},
      InviteOutMapUserJoinTeam() {}, setAutoAgreeApplyStarsSecretTeam() {},
      ExitStarsSecretTeam() {} } } } },
  _$a: { SceneUtil: { curScene: 0, isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _Dvt: { _Hvt: { ins: { challengePhyStren: 0 } } },
};
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, status: () => ({}) } } };
globalThis.KVPV_DESKTOP_CONTROL = { statusLite: () => ({ companionRole: 'main' }) };
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_GUILD_BOSS = { active: () => false, priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_TEAM_COORDINATOR = { status: () => ({ accounts: [] }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/47-boss-team.mjs');
initialize();
const boss = globalThis.KVPV_BOSS_TEAM;
assert.ok(boss);

test('carried locks prune to bounded size on init', () => {
  const locks = boss._handoff().locks;
  assert.ok(locks.length <= 129, 'locks bounded, got ' + locks.length);
  assert.ok(!locks.includes('old/0'), 'oldest pruned first');
});

/* Boss team (47) round 9, measurable evolution: the clone's three exit
 * sends (old boss team, current activity, old dungeon room) were one-shot.
 * One refused rqEtScene(0) left the clone yielding its whole profile until
 * the 120s pending TTL expired. Exits now retry every 15s like the join
 * send: worst-case recovery from a refused exit drops 120s -> 15s, bounded
 * by the same TTL (<=8 sends).
 *   node --test tests/logic/boss-team-exit-retry.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = '22222'; // clone
let exits = 0, joins = 0;
const model = {
  teamPlayerData: [], curmapidScene: 2711, curMapLvScene: 1, curlineScene: 1,
  autoAgreeApplyStarsSecretTeam: 0, strengthvalue: 1,
  getInvitedList: (f) => f === 657 ? [['11111', 'main', 2711, 1, 1, 'team9']] : [],
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '22222', isDead: false } } },
  _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model },
    _jvt: { ins: {
      GetSelfStarsSecretTeamInfo() {},
      ExitStarsSecretTeam() {},
      checkCanEnterSenceTeam: () => joins++,
    } },
  } },
  _$a: { SceneUtil: { curScene: 10, isCommonScene: false }, _yo: { ins: { isInMission: true } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _Dvt: { _Hvt: { ins: { challengePhyStren: 1 } } },
  _sst: { _Cht: { inst: { rqEtScene: () => exits++ } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: { exitSerAreRoom() {} } } },
};
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {},
  status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DESKTOP_CONTROL = { statusLite: () => ({ companionRole: 'clone' }) };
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

test('refused activity exit retries every 15s instead of dying at TTL', () => {
  boss.sync(); // pending accepted, first exit send
  assert.equal(exits, 1, 'first exit sent');
  assert.equal(boss.status().reason, 'waiting_current_activity_exit_ack');
  now += 5000; boss.sync();
  assert.equal(exits, 1, 'no spam inside the retry interval');
  now += 10000; boss.sync();
  assert.equal(exits, 2, 'retry at 15s: recovery 120s -> 15s');
  now += 15000; boss.sync();
  assert.equal(exits, 3, 'bounded retries continue until TTL/ACK');
  assert.equal(joins, 0, 'join not sent while exit unacked');
});

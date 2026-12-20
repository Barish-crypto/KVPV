/* Guild boss (48) round 11, measurable evolution: leaving the old dungeon
 * room before boss entry was one-shot. One refused exitSerAreRoom held
 * priority()/the combat lease until the inspiration window expired (up to
 * 30m), starving boss-team/combat/daily. Bounded retry like the other exits:
 * every 15s, max 6 sends, then failEntry + release. Worst-case priority
 * hold drops 1800s -> 90s (20x).
 *   node --test tests/logic/guild-boss-room-leave-retry.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let leaves = 0, entries = 0, releases = 0;
const svr = () => Math.floor(now / 1000);
const model = { inspireEndTime: svr() + 1800, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: false };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {} } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => true, teamtype: 2 } },
    _u3t: { ins: { exitSerAreRoom: () => leaves++ } } },
  _sst: { _Cht: { inst: { rqEtScene: () => entries++ } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 5 } } };
globalThis._Sa = { svrTime: svr(), notify: { on() {}, off() {} } };
globalThis.KVPV = { core: { scene: {
  acquire: () => true, renew() {}, release: () => releases++,
  status: () => ({ tag: 'guild-boss-priority' }),
} } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/48-guild-boss.mjs');
initialize();
const guild = globalThis.KVPV_GUILD_BOSS;
assert.ok(guild);

test('refused room leave retries bounded, then releases priority', () => {
  assert.equal(leaves, 1, 'first leave sent on init tick');
  assert.equal(guild.priority(), true);
  now += 5000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(leaves, 1, 'no spam inside retry interval');
  for (let i = 0; i < 5; i++) { now += 15000; globalThis._Sa.svrTime = svr(); guild.sync(); }
  assert.equal(leaves, 6, 'six bounded sends');
  now += 15000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(guild.priority(), false, 'priority released at 90s, not 30m');
  assert.equal(guild.status().reason, 'old_room_exit_ack_timeout');
  assert.equal(entries, 0, 'boss entry never sent while room leave unacked');
  assert.ok(releases >= 1, 'combat lease released');
});

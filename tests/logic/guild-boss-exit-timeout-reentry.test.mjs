/* Guild boss (48) round 21, measurable evolution: when leaving the old
 * activity timed out, pending was dropped but the rally key stayed in
 * seen, so that inspiration window could never be re-entered. The exit
 * timeout now goes through failEntry (clears seen, counts the failure),
 * so the rally is pursued again while inspiration remains.
 * Rally outcome: lost for the window -> re-pursued next tick.
 *   node --test tests/logic/guild-boss-exit-timeout-reentry.test.mjs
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
let exits = 0;
const svr = () => Math.floor(now / 1000);
const model = { inspireEndTime: svr() + 1800, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: false };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {} } } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { isInMission: true } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: {} } },
  _sst: { _Cht: { inst: { rqEtScene: () => exits++ } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 5 } } };
globalThis._Sa = { svrTime: svr(), notify: { on() {}, off() {} } };
globalThis.KVPV = { core: { scene: {
  acquire: () => true, renew() {}, release() {},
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

test('old-activity exit timeout re-pursues the rally', () => {
  assert.equal(exits, 1, 'first exit sent on init tick');
  for (let i = 0; i < 6; i++) { now += 15000; globalThis._Sa.svrTime = svr(); guild.sync(); }
  assert.equal(guild.status().reason, 'current_activity_exit_ack_timeout');
  assert.equal(guild.priority(), false, 'pending dropped after bounded exit tries');
  guild.sync();
  assert.equal(guild.priority(), true, 'same rally pursued again, seen was cleared');
});

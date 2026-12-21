/* Guild boss (48) round 20, measurable evolution: with native auto-entry
 * on, a failed auto entry just timed out twice and the rally was lost,
 * even though manual rqEtScene entry was available. After one native-auto
 * timeout the same rally falls back to manual entry.
 * Rally outcome: lost after 2 native timeouts -> manual entry at 60s.
 *   node --test tests/logic/guild-boss-native-auto-fallback.test.mjs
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
let entries = 0;
const svr = () => Math.floor(now / 1000);
const model = { inspireEndTime: svr() + 1800, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: true };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {} } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: {} } },
  _sst: { _Cht: { inst: { rqEtScene: () => entries++ } } },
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

test('native auto timeout falls back to manual entry for same rally', () => {
  assert.equal(entries, 0, 'no manual entry while native auto owns it');
  now += 61000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(guild.status().reason, 'native_auto_entry_ack_timeout');
  guild.sync();
  assert.equal(entries, 1, 'manual entry sent for same rally after native failure');
  assert.equal(guild.priority(), true, 'rally still pursued, not lost');
});

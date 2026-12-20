/* Guild boss (48) round 16, measurable evolution: boss entry was sent
 * once and only retried after the 60s ACK timeout, so a rally with little
 * inspiration left died on one swallowed rqEtScene. Entry now retries
 * every 20s, max 3 sends, still failing the entry at 60s.
 * Recovery from a lost entry ACK: 60s -> 20s (3x), sends bounded.
 *   node --test tests/logic/guild-boss-entry-retry.test.mjs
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
let entries = 0, releases = 0;
const svr = () => Math.floor(now / 1000);
const model = { inspireEndTime: svr() + 1800, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: false };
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

test('lost entry ACK retries at 20s, bounded, then fails at 60s', () => {
  assert.equal(entries, 1, 'first entry sent on init tick');
  now += 10000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(entries, 1, 'no spam inside retry interval');
  now += 10000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(entries, 2, 'entry retries at 20s, not after 60s timeout');
  now += 20000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(entries, 3, 'third bounded send');
  now += 21000; globalThis._Sa.svrTime = svr(); guild.sync();
  assert.equal(guild.status().reason, 'team_boss_entry_ack_timeout');
  assert.ok(releases >= 1, 'lease released after bounded failure');
});

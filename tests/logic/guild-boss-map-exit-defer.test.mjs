/* Guild boss (48) round 24, measurable evolution: when leaving the
 * boss map timed out, pending was dropped and the rally key stayed in
 * seen, so the actor stranded in map 3301 with no exit retry ever.
 * Exit timeout now defers 5 minutes with pending kept (priority is
 * already false once entered), then a fresh bounded exit budget runs.
 * Stranded-in-boss-map: unbounded -> exit retry at 5m.
 *   node --test tests/logic/guild-boss-map-exit-defer.test.mjs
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
globalThis.KVPV_GUILD_BOSS = {
  _handoff: () => ({ actor: 'actor1',
    pending: { key: '777/' + (svr() + 1800) + '/0', team: '777',
      until: svr() + 1800, at: now - 60000, entered: true,
      battleEnded: true, enterSent: true },
    saved: null, seen: ['777/' + (svr() + 1800) + '/0'],
    entryFails: [], nativeAutoFailed: [] }),
  stop() {},
};
const model = { inspireEndTime: svr() + 1800, leftFightTm: 0, curTeamPassLayer: 0, c_isAutoIn: false };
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
globalThis._C = { _Mn: { _Cn: { currentID: 3301 } } };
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

test('boss-map exit timeout defers, then retries exit', () => {
  assert.equal(exits, 1, 'first exit sent on init tick');
  for (let i = 0; i < 6; i++) { now += 15000; globalThis._Sa.svrTime = svr(); guild.sync(); }
  assert.equal(guild.status().reason, 'team_boss_exit_ack_timeout_defer');
  assert.ok(guild.status().pending, 'pending kept so exit can resume');
  assert.equal(guild.priority(), false, 'entered pending does not block priority');
  const before = exits;
  now += 60000; guild.sync();
  assert.equal(exits, before, 'no exit spam during defer');
  now += 4 * 60000 + 1000; guild.sync();
  assert.equal(exits, before + 1, 'fresh exit budget after 5m defer');
});

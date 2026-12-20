/* Guild boss (48): losing/changing the fight team mid-pending used to wedge
 * the module forever. Before entry, `common() && !enterSent` dropped the
 * pending but left the rally key in `seen`, so the same inspiration window
 * could never be re-entered; after enterSent (or once inside map 3301) the
 * team check returned before every exit path, so priority() stayed true and
 * starved boss-team/combat/daily behind a dead wait.
 *   node --test tests/logic/guild-boss-team-changed.test.mjs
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
let entries = [], releases = 0;
const model = { inspireEndTime: 0, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: false };
const team = { id: '777', hasFightTeam: () => team.id !== '', getMyFightTeamId: () => team.id };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model }, _h1: { inst: team }, _qvn: { inst: { getFTBossInfo() {} } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _sst: { _Cht: { inst: { rqEtScene: (m) => entries.push(m) } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 5 } } };
globalThis._Sa = { svrTime: 0, notify: { on() {}, off() {} } };
globalThis.KVPV = { core: { scene: {
  acquire: () => true, renew() {}, release: () => releases++,
  status: () => ({ tag: 'guild-boss-priority' }),
} } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

function rally() { // fresh inspiration window, server clock in seconds
  globalThis._Sa.svrTime = Math.floor(now / 1000);
  model.inspireEndTime = globalThis._Sa.svrTime + 1800;
  model.leftFightTm = 1; model.curTeamPassLayer = 0;
}

const { initialize } = await import('../../esm/modules/48-guild-boss.mjs');
rally();
initialize();
const guild = globalThis.KVPV_GUILD_BOSS;
assert.ok(guild);

test('entry is sent once for a live rally', () => {
  assert.deepEqual(entries, [3301]);
  assert.equal(guild.priority(), true);
});

test('brief team flicker does not drop the pending entry', () => {
  team.id = '';
  now += 1000; guild.sync();
  assert.ok(guild.status().pending, 'pending survives a model flicker');
  assert.equal(guild.status().reason, 'waiting_fight_team_restore');
  team.id = '777';
  now += 1000; guild.sync();
  assert.ok(guild.status().pending, 'pending resumes when the team returns');
  assert.deepEqual(entries, [3301], 'no duplicate entry send');
});

test('team lost past the grace clears pending, seen and priority', () => {
  team.id = '';
  now += 1000; guild.sync(); // grace starts
  now += 11000; guild.sync(); // grace expires
  assert.equal(guild.status().pending, null, 'dead pending dropped');
  assert.equal(guild.priority(), false, 'no longer starves other work');
  assert.equal(guild.status().reason, 'fight_team_changed_no_entry');
  // Same rally, team restored: seen must not suppress the retry.
  team.id = '777'; rally();
  now += 1000; guild.sync();
  assert.deepEqual(entries, [3301, 3301], 'same inspiration window re-entered');
  assert.ok(guild.status().pending);
});

test('team change inside the boss map still reaches the exit path', () => {
  globalThis._C._Mn._Cn.currentID = 3301;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  guild.sync();
  assert.equal(guild.status().reason, 'fighting_team_boss');
  team.id = '888'; // dissolved / re-formed under a new id mid-fight
  model.leftFightTm = 0; // boss finished
  now += 1000; guild.sync();
  assert.equal(entries.at(-1), 0, 'exit request sent despite team change');
  assert.equal(guild.status().reason, 'waiting_team_boss_return_ack');
});

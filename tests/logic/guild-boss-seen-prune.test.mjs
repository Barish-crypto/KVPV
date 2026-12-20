/* Guild boss (48): `seen` rally keys accumulated forever in a long-lived
 * tab (entryFails was capped, seen was not), and status() handed out the
 * live pending object for any caller to mutate. Expired rally keys are
 * pruned by their until timestamp; status returns a copy.
 *   node --test tests/logic/guild-boss-seen-prune.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const svr = Math.floor(now / 1000);
const oldKeys = Array.from({ length: 40 }, (_, i) => `777/${svr - 86400 - i}/0`);
globalThis.KVPV_GUILD_BOSS = {
  _handoff: () => ({
    actor: 'actor1',
    pending: { key: `777/${svr + 1800}/0`, team: '777', until: svr + 1800,
      at: now, entered: true, enterSent: true, exitSent: false },
    saved: null,
    seen: [...oldKeys, `777/${svr + 1800}/0`],
    entryFails: oldKeys.map((k) => [k, 2]),
  }),
  stop() {},
};
const model = { inspireEndTime: svr + 1800, leftFightTm: 1, curTeamPassLayer: 0, c_isAutoIn: false };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {} } } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { isInMission: true } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _sst: { _Cht: { inst: { rqEtScene() {} } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 3301 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 5 } } };
globalThis._Sa = { svrTime: svr, notify: { on() {}, off() {} } };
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

test('expired rally keys are pruned, live key kept', () => {
  const h = guild._handoff();
  assert.deepEqual(h.seen, [`777/${svr + 1800}/0`]);
  assert.deepEqual(h.entryFails, []);
});

test('status pending is a copy, not the live object', () => {
  const p = guild.status().pending;
  assert.ok(p);
  p.entered = false; p.key = 'hacked';
  const again = guild.status().pending;
  assert.equal(again.entered, true);
  assert.equal(again.key, `777/${svr + 1800}/0`);
});

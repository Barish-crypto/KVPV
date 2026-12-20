/* Lane 18 PvP round 7 pin: transient actor mismatch (relogin/actor
 * switch) must not permanently stop 30-tienvi-goals / 15-honor-targets;
 * both recover on the next tick once the actor matches again.
 *   node --test tests/logic/pvp-lane18-round7.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_QUEST_GOALS = { sync() {} };
globalThis.KVPV_QUEST_PRIORITY = { start() {} };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } },
  _mei: { ins: { getXianweiTaskDataById: () => null } } };
const player = { actorId: '999999', isDead: false, selectTar() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: player } },
  _G_n: { _U_n: { ins: { tasks: [[5, 0, 0]] } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { intoSce: [100] } } },
};
globalThis._Sa = { notify: { on() {}, off() {} } };

const tienvi = await import('../../esm/modules/30-tienvi-goals.mjs');
tienvi.initialize();
const tv = globalThis.KVPV_TIENVI_GOALS;

test('tienvi survives actor mismatch and recovers', () => {
  assert.equal(tv.status().enabled, true, 'not stopped by mismatch at boot');
  assert.equal(tv.status().reason, 'waiting_actor');
  player.actorId = '123456';
  tv.sync();
  assert.equal(tv.status().reason, 'tracking_native_tasks');
  assert.equal(tv.status().tasks.length, 1);
});

test('honor survives actor mismatch and recovers', async () => {
  player.actorId = '999999';
  const honor = await import('../../esm/modules/15-honor-targets.mjs');
  honor.initialize();
  const h = globalThis.KVPV_HONOR_TARGET;
  assert.equal(h.status().enabled, true, 'not stopped by mismatch at boot');
  player.actorId = '123456';
  h.sync();
  assert.equal(h.status().reason, 'outside_vinh_du', 'ticks again after recovery');
});

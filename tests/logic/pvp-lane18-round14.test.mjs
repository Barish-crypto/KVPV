/* Lane 18 PvP round 14: invariant 9 — every PvP module survives its
 * native model/rpc vanishing mid-run (partial client reload): with
 * empty native namespaces, initialize + tick + status + stop must not
 * throw. Measured across all 8 scope modules.
 *   node --test tests/logic/pvp-lane18-round14.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }),
  quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_QUEST_GOALS = { sync() {} };
globalThis.KVPV_QUEST_PRIORITY = { start() {} };
globalThis._Ba = {};           // every native namespace gone
globalThis._C = {};
globalThis._ft = {};
globalThis._Sa = {};
globalThis._rka = {};

const MODULES = [
  ['15-honor-targets.mjs', 'KVPV_HONOR_TARGET'],
  ['30-tienvi-goals.mjs', 'KVPV_TIENVI_GOALS'],
  ['65-marry-arena.mjs', 'KVPV_MARRY_ARENA'],
  ['71-kiem-khieu.mjs', 'KVPV_KIEM_KHIEU'],
  ['71-kiem-khieu-basic.mjs', 'KVPV_KIEM_KHIEU_BASIC'],
  ['74-tien-ton-native-auto.mjs', 'KVPV_TIEN_TON_AUTO'],
  ['86-tien-duyen-dai-chien.mjs', 'KVPV_TIEN_DUYEN_DAI_CHIEN'],
  ['87-crossserver-achievements.mjs', 'KVPV_CROSSSERVER_ACHIEVEMENTS'],
];
test('invariant 9: null-native fuzz over 8/8 scope modules', async () => {
  for (const [file, apiName] of MODULES) {
    const mod = await import('../../esm/modules/' + file);
    assert.doesNotThrow(() => mod.initialize(), file + ' initialize');
    const api = globalThis[apiName];
    assert.ok(api, file + ' installs ' + apiName);
    assert.doesNotThrow(() => (api.tick ?? api.sync)?.call(api), file + ' tick');
    const st = api.status();
    assert.ok(typeof st.reason === 'string' && st.reason.length > 0,
      file + ' reports a reason with natives gone: ' + st.reason);
    assert.doesNotThrow(() => api.stop(), file + ' stop');
  }
});

/* Làn 9 vòng 11: material-reserve apply 1s không gọi stop/disable lặp
 * khi không có gì bật lại; re-enable bị tắt lại ngay tick kế.
 *   node --test tests/logic/infra-lane9-round11.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
after(() => { Date.now = realNow; });

test('material reserve skips redundant stop/disable, catches re-enable', async () => {
  let stops = 0;
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 123 } } } };
  globalThis.KVPV_FABAO_FAST = { stop() { stops++; } };
  globalThis.KVPV_SOUL_STONE_FAST = { stop() { stops++; } };
  globalThis.KVPV_UPGRADES = { config: { autoWeapon: true, autoWing: false } };
  globalThis.KVPV_BG_RESOURCES = { config: { enabled: { a: true } } };
  globalThis.KVPV_V875 = { config: { autoFeed: true } };
  globalThis.KVPV_V877 = { config: { autoFeed: false } };
  globalThis.KVPV_V880 = { config: { autoWeapon: true, autoWing: true, autoArm: true } };
  const mod = await load('00-material-reserve.mjs', '?lane9r11=1');
  mod.initialize();
  const api = globalThis.KVPV_MATERIAL_RESERVE;
  assert.equal(globalThis.KVPV_UPGRADES.config.autoWeapon, false);
  const stopsAfterInit = stops;
  assert.ok(stopsAfterInit >= 2);
  for (let i = 0; i < 30; i++) { now += 1000; api.apply(); }
  assert.equal(stops, stopsAfterInit, '30 idle ticks: no redundant stop calls');
  assert.ok(api.status().skipped >= 30, 'skipped ticks counted');
  globalThis.KVPV_UPGRADES.config.autoWeapon = true; // legacy sender re-enables
  now += 1000; api.apply();
  assert.equal(globalThis.KVPV_UPGRADES.config.autoWeapon, false, 're-enable caught next tick');
  assert.ok(stops > stopsAfterInit, 'stop re-issued on change');
  api.stop();
});

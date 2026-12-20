/* Làn 9 vòng 15: territory-loot decide() phải gate active() như shouldBlock
 * (halt/sai actor/sai map không ghi skipped vĩnh viễn) và skipped hết hạn
 * theo ngày daily.
 *   node --test tests/logic/infra-lane9-round15.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 Saigon
Date.now = () => now;
after(() => { Date.now = realNow; });

const target = (occ, name, hpPct) => ({
  property: { get: k => ({ type: 1, occ, name, hp: [hpPct, 100] })[k] },
});

test('decide gates on active and skipped expires next daily day', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 123 } } }, _$a: { _yo: { ins: { intoSce: [2164] } } } };
  globalThis.KVPV_DAILY = { quickState: () => ({ job: 'lanhdia' }) };
  const mod = await load('00-territory-loot.mjs', '?lane9r15=1');
  mod.initialize();
  const api = globalThis.KVPV_TERRITORY_LOOT;
  api.setCutoff(10);
  const state = {};
  const args = () => ({ ids: [11, 22], final: 22, selected: 11,
    target: target(11, 'Boss Than Binh', 5), state, alive: () => true, dead: () => false });

  globalThis.__KVPV_UNIVERSAL_HALTED = true;
  const halted = api.decide(args());
  assert.equal(halted.done, false);
  assert.deepEqual(state.territoryLoot?.skipped ?? {}, {}, 'halted: no permanent skip recorded');
  delete globalThis.__KVPV_UNIVERSAL_HALTED;

  const active = api.decide(args());
  assert.equal(active.next, 22, 'boss at/below cutoff skipped while active');
  assert.deepEqual(Object.keys(state.territoryLoot.skipped), ['11']);

  now += 86400000; // next daily day
  const nextDay = api.decide({ ...args(), target: target(22, 'Boss Thuong', 90) });
  assert.equal(nextDay.next, 11, 'yesterday skip expired, boss eligible again');
});

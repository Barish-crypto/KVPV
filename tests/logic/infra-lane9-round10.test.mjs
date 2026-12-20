/* Làn 9 vòng 10: burst30s phải đúng cả khi encounter dài — buffer
 * damageEvents bị prune 30s/castEvents cap 256 nên tính lại lúc report
 * mất event đầu trận. Đếm tăng dần lúc cast/result.
 *   node --test tests/logic/infra-lane9-round10.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
globalThis.KVPV_SKILL_CATALOG = { isBasic: id => id < 9000, isActive: id => id >= 9000 };
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
after(() => { Date.now = realNow; });

test('burst30s survives buffer pruning in a long encounter', async () => {
  const mod = await load('00-combat-metrics.mjs', '?lane9r10=1');
  mod.initialize();
  const m = globalThis.KVPV_COMBAT_METRICS.create();
  m.open({ key: 'long', bossId: 1, occ: 2, scene: 3 });
  for (let i = 0; i < 10; i++) { m.cast(i, 8001); m.result(i, true, 1000); }
  now += 120000; // 2 minutes in: early events pruned from rolling buffer
  for (let i = 0; i < 300; i++) { m.cast(1000 + i, 8002); m.result(1000 + i, true, 500); }
  const burst = m.report().current.burst30s;
  assert.equal(burst.casts, 10, 'only first-30s casts counted');
  assert.equal(burst.matchedDamage, 10000, 'first-30s damage not lost to pruning');
  assert.equal(burst.complete, true);
  assert.equal(burst.bySkill.find(r => r.id === 8001).hits, 10);
  m.close();
  const done = m.report().completed.at(-1).burst30s;
  assert.equal(done.matchedDamage, 10000, 'completed burst30s stable');
});

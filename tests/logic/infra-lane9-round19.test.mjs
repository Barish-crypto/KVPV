/* Làn 9 vòng 19: castEvents cap 256 evict chunk thay shift() mỗi cast;
 * report/burst không đổi sau 2000 cast.
 *   node --test tests/logic/infra-lane9-round19.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
globalThis.KVPV_SKILL_CATALOG = { isBasic: id => id < 9000, isActive: id => id >= 9000 };

test('metrics stay exact past castEvents cap with chunk eviction', async () => {
  const mod = await load('00-combat-metrics.mjs', '?lane9r19=1');
  mod.initialize();
  const m = globalThis.KVPV_COMBAT_METRICS.create();
  m.open({ key: 'k', bossId: 1, occ: 2, scene: 3 });
  for (let i = 0; i < 2000; i++) { m.cast(i, 8001); m.result(i, true, 100); }
  const rep = m.report();
  assert.equal(rep.current.burst30s.casts, 2000);
  assert.equal(rep.current.burst30s.matchedDamage, 200000);
  const row = rep.current.skills.find(r => r.id === 8001);
  assert.equal(row.attempts, 2000);
  assert.equal(row.hits, 2000);
  m.close();
});

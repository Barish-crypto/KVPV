/* Làn 9 vòng 9: combat-metrics report() đo được — snapshot một lượt qua
 * damageEvents, group cache, completed clone cache. Giá trị không đổi.
 *   node --test tests/logic/infra-lane9-round9.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
globalThis.KVPV_SKILL_CATALOG = { isBasic: id => id < 9000, isActive: id => id >= 9000 };

test('combat metrics report values unchanged, completed clone cached', async () => {
  const mod = await load('00-combat-metrics.mjs', '?lane9r9=1');
  mod.initialize();
  const m = globalThis.KVPV_COMBAT_METRICS.create();
  m.open({ key: 'a', bossId: 1, occ: 2, scene: 3 });
  m.cast(1, 8001); m.result(1, true, 5000);
  m.cast(2, 1001 + 8000); m.result(2, true, 9000);
  m.cast(3, 8001); m.result(3, false);
  m.close();
  m.open({ key: 'b', bossId: 2, occ: 2, scene: 3 });
  m.cast(4, 8002); m.result(4, true, 3000);
  const r1 = m.report();
  assert.equal(r1.completed.length, 1);
  assert.equal(r1.completed[0].summary.matchedDamage, 14000);
  assert.equal(r1.completed[0].groups.basic.matchedDamage, 5000);
  assert.equal(r1.completed[0].groups.tuyetHoc.matchedDamage, 9000);
  assert.equal(r1.completed[0].groups.basic.hits, 1);
  assert.equal(r1.completed[0].skills.find(s => s.id === 8001).unconfirmed, 1);
  assert.equal(r1.current.summary.matchedDamage, 3000);
  const r2 = m.report();
  assert.equal(r2.completed, r1.completed, 'completed clone reused until next close');
  m.close();
  const r3 = m.report();
  assert.equal(r3.completed.length, 2);
  assert.notEqual(r3.completed, r1.completed, 'close invalidates clone cache');
});

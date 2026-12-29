/* Làn 15 vòng 43: "điểm" không phải que diêm (corpus 2250 chuỗi).
 *   node --test tests/logic/economy-lane15-round43.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test.skip('diem (points) passes, diem (matches) blocked', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r43=1');
  mod.initialize();
  const u = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Lịch Luyện điểm', 'Nhận quà mốc điểm', 'Thẻ Điểm Danh'])
    assert.equal(u.check(30230002, n).blocked, false, n);
  for (const n of ['Que Diêm', 'Hộp Diêm', 'Diêm Lễ Hội', 'Pháo Hoa'])
    assert.equal(u.check(30230002, n).blocked, true, n);
});

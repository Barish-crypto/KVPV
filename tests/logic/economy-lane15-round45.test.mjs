/* Làn 15 vòng 45: corpus client 1530 chuỗi VN; thẻ tuần + nhẫn cưới.
 *   node --test tests/logic/economy-lane15-round45.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test.skip('weekly card and wedding ring need decision', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r45=1');
  mod.initialize();
  const u = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Thẻ Tuần', 'Thẻ Tuần Đặc Quyền', 'Chọn Nhẫn Cưới',
    'Nhẫn Cưới'])
    assert.equal(u.check(30230002, n).blocked, true, n);
  assert.equal(u.check(30230002, 'Thẻ Điểm Danh').blocked, false);
});

/* Làn 15 vòng 35: đồ nạp/thẻ/vé quay cần quyết định thời điểm, không tự dùng.
 *   node --test tests/logic/economy-lane15-round35.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('guard disabled: paid/gacha timing items pass with guard_disabled reason', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r35=1');
  mod.initialize();
  const u = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Quà Nạp Đầu', 'Thẻ Tháng', 'Thẻ Quý', 'Vé Quay',
    'Lệnh Quay Thưởng', 'Bình EXP', 'Đá Cường Hóa', 'Vé Săn Boss']) {
    const v = u.check(30230002, n);
    assert.equal(v.blocked, false, n);
    assert.equal(v.reason, 'guard_disabled', n);
  }
});

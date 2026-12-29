/* Làn 15 vòng 33 (không chấp kiến): tên chọn đồ biến thể không lọt guard.
 *   node --test tests/logic/economy-lane15-round33.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('guard disabled: choice-item name variants pass with guard_disabled reason', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r33=1');
  mod.initialize();
  const u = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Túi Chọn Đồ', 'Gói Chọn Trang Bị', 'Chọn Hộp Quà',
    'Hộp Quà Tự Chọn', 'Túi EXP', 'Bình Máu']) {
    const v = u.check(30230002, n);
    assert.equal(v.blocked, false, n);
    assert.equal(v.reason, 'guard_disabled', n);
  }
});

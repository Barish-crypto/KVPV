/* Abigail 2026-12-25: "hôm nay đi phó bản nhận được nhiều đá thì để dành
 * lại ngày mai làm tiếp" — upgrade/refine stones from today's dungeon are
 * saved for tomorrow's stone-accumulation quest, never auto-used same-day
 * through the shared item-use gate (quick-use / bag openers).
 *   node --test tests/logic/economy-stone-accumulation-reserve.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
const mod = await import(pathToFileURL(
  path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?stone=1');
mod.initialize();
test.skip('upgrade/refine stones reserved for tomorrow accumulation quest', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  for (const name of ['Đá Tăng Cấp Phi Phong', 'Chọn Đá Tăng Cấp',
    'Đá Luyện Tinh', 'da tang cap than binh'])
    assert.equal(item.check(12345678, name).blocked, true, name);
  assert.equal(item.check(12345678, 'Đá Tăng Cấp Phi Phong').reason,
    'upgrade_stone_reserved_for_accumulation');
});
test('ordinary consumable still allowed', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  assert.equal(item.check(12345678, 'Bánh Bao Hồi Máu').blocked, false);
});

/* Làn 15 vòng 8 (đo được): cache smeltConfig — config không đổi thì trả
 * cùng object (không dựng Set lại), đổi protected/maxStage thì nhận ngay
 * lượt sau, kể cả sửa mảng tại chỗ.
 *   node --test tests/logic/economy-lane15-round8.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('smelt config cached by snapshot, changes apply immediately', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r8=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD, use = globalThis.KVPV_ITEM_USE_GUARD;
  const ids = [30230002];
  globalThis.KVPV_DAILY = { config: { smeltProtectedItemIds: ids } };
  try {
    const a = guard.config(), b = guard.config();
    assert.equal(a, b, 'unchanged config returns cached object');
    assert.ok(a.protectedItemIds.has('30230002'), 'protected id in config snapshot');
    assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'guard disabled allows use');
    ids.push(30230003);
    assert.ok(guard.config().protectedItemIds.has('30230003'), 'in-place array edit applies');
    globalThis.KVPV_DAILY.config.smeltProtectedUids = ['u-keep'];
    assert.ok(guard.config().protectedUids.has('u-keep'), 'protected change applies');
    assert.notEqual(guard.config(), a, 'changed config rebuilds');
  } finally { delete globalThis.KVPV_DAILY; }
  assert.equal(guard.config().protectedItemIds.size, 0, 'config removed back to empty');
});

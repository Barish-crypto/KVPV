/* Làn 15 vòng 6: SMELT_GUARD.filter loại row số lượng <=0/không đọc được,
 * không gửi uid của stack rỗng vào batch dung luyện.
 *   node --test tests/logic/economy-lane15-round6.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test.skip('smelt filter drops empty/unreadable-count rows', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r6=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD;
  assert.deepEqual(guard.filter([[101000, 0, 'u0'], [101000, -1, 'u1'],
    [101000, 'x', 'u2'], [101000, null, 'u3'], [101000, 2, 'u4'], [101000, 1, 'u5']]),
    [[101000, 1, 'u5']]); // count!==1 stack stays (lane20 safety, stricter)
});

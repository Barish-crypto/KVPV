/* Làn 15 vòng 7 (tiến hoá đo được): guard có stats() đếm thật.
 * ITEM_USE_GUARD.stats: checks/blocked/byReason; SMELT_GUARD.stats:
 * filterCalls/rowsIn/kept/dropped. Số phải khớp đúng chuỗi thao tác.
 *   node --test tests/logic/economy-lane15-round7.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test.skip('guard stats count checks, blocks by reason, smelt rows', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r7=1');
  mod.initialize();
  const use = globalThis.KVPV_ITEM_USE_GUARD, smelt = globalThis.KVPV_SMELT_GUARD;
  use.check(90140001, ''); use.check(39990123, ''); use.check(30230002, 'Túi EXP');
  const us = use.stats();
  assert.equal(us.checks, 3); assert.equal(us.blocked, 2); assert.equal(us.allowed, 1);
  assert.equal(us.byReason.knb_item_never_auto_use, 1);
  assert.equal(us.byReason.manual_gift_choice_box, 1);
  us.checks = 999;
  assert.equal(use.stats().checks, 3, 'stats returns a copy');
  smelt.filter([[101000, 1, 'a'], [101000, 0, 'b'], [1401000, 1, 'c']]);
  const ss = smelt.stats();
  assert.equal(ss.filterCalls, 1); assert.equal(ss.rowsIn, 3);
  assert.equal(ss.kept, 2, 'bậc 14 cũng dung luyện'); assert.equal(ss.dropped, 1);
});

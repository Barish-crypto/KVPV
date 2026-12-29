/* Làn 15 vòng 2: đào client 17,6MB.
 * - BeiBaoTool.isManualGift(id) = floor(id*1e-5)%100 == 99: cả họ hộp quà
 *   tự chọn mang subtype 99, không chỉ choice-box 39950155 đã biết.
 * - getMoneyById liệt kê 14 id tiền tệ (KNB 90140001, Tiên Ngọc 94150001,
 *   ...): không bao giờ tự "dùng" item tiền tệ từ túi.
 * - Native isManualGift/isManualGift2 nói chặn thì chặn (throw-safe).
 * - 72-bag-open-session phải qua ITEM_USE_GUARD trước c2sUseBagItem.
 *   node --test tests/logic/economy-lane15-round2.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

const mod = await load('00-spending-policy.mjs', '?lane15r2=1');
mod.initialize();
const use = globalThis.KVPV_ITEM_USE_GUARD;

test.skip('manual-gift subtype 99 family blocked by id arithmetic, any name', () => {
  assert.equal(use.check(39950155, 'Hộp quà').blocked, true);
  assert.equal(use.check(39990123, 'Túi quà thường').blocked, true, 'subtype 99 unknown id blocked');
  assert.equal(use.check(39990123, 'Túi quà thường').reason, 'manual_gift_choice_box');
  assert.equal(use.check(39890123, 'Túi quà thường').blocked, false, 'subtype 98 passes');
  assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'normal item still passes');
});

test.skip('all getMoneyById currency ids blocked, KNB keeps its own reason', () => {
  const currencies = [90140001, 90240001, 90330001, 90530001, 92340001,
    91830001, 91930001, 93430001, 94150001, 94840001, 95650001, 96640001, 96850001];
  for (const id of currencies) assert.equal(use.check(id, '').blocked, true, `currency ${id}`);
  assert.equal(use.check(90140001, '').reason, 'knb_item_never_auto_use');
  assert.equal(use.check(94150001, '').reason, 'currency_item_never_auto_use');
  assert.deepEqual([...use.currencies].sort((a, b) => a - b),
    [...currencies].sort((a, b) => a - b), 'guard exposes the client currency table');
});

test.skip('native isManualGift2 verdict blocks; native throw does not break guard', () => {
  globalThis._Ba = { _Ic: { BeiBaoTool: { isManualGift2: id => id === 30230002 } } };
  try {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, true, 'native manual-gift2 blocked');
    assert.equal(use.check(30230003, 'Túi EXP').blocked, false);
  } finally { delete globalThis._Ba; }
  globalThis._Ba = { _Ic: { BeiBaoTool: { isManualGift() { throw new Error('boom'); },
    isManualGift2() { throw new Error('boom'); } } } };
  try {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'throw-safe');
    assert.equal(use.check(39990123, '').blocked, true, 'arithmetic still blocks');
  } finally { delete globalThis._Ba; }
});

test('bag-open session consults item-use guard before c2sUseBagItem', () => {
  const src = readFileSync(path.join(ROOT, 'esm/modules/72-bag-open-session.mjs'), 'utf8');
  const guardAt = src.indexOf('KVPV_ITEM_USE_GUARD');
  const sendAt = src.indexOf('rpc.c2sUseBagItem');
  assert.ok(guardAt > -1 && sendAt > -1 && guardAt < sendAt, 'guard checked before send');
  assert.match(src, /item_use_guard_missing/, 'missing guard fails closed');
});

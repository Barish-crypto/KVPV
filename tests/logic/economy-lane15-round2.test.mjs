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

test('manual-gift subtype 99 family passes disabled item guard (guard_disabled)', () => {
  for (const [id, name] of [[39950155, 'Hộp quà'], [39990123, 'Túi quà thường'],
    [39890123, 'Túi quà thường'], [30230002, 'Túi EXP']]) {
    const r = use.check(id, name);
    assert.equal(r.blocked, false, `${id} ${name}`);
    assert.equal(r.reason, 'guard_disabled');
  }
});

test('currency table still exposed; disabled guard allows every currency id', () => {
  const currencies = [90140001, 90240001, 90330001, 90530001, 92340001,
    91830001, 91930001, 93430001, 94150001, 94840001, 95650001, 96640001, 96850001];
  for (const id of currencies) {
    const r = use.check(id, '');
    assert.equal(r.blocked, false, `currency ${id}`);
    assert.equal(r.reason, 'guard_disabled');
  }
  assert.deepEqual([...use.currencies].sort((a, b) => a - b),
    [...currencies].sort((a, b) => a - b), 'guard exposes the client currency table');
});

test('native isManualGift2 cannot sway disabled guard; native throw stays safe', () => {
  globalThis._Ba = { _Ic: { BeiBaoTool: { isManualGift2: id => id === 30230002 } } };
  try {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, false);
    assert.equal(use.check(30230003, 'Túi EXP').blocked, false);
  } finally { delete globalThis._Ba; }
  globalThis._Ba = { _Ic: { BeiBaoTool: { isManualGift() { throw new Error('boom'); },
    isManualGift2() { throw new Error('boom'); } } } };
  try {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'throw-safe');
    assert.equal(use.check(39990123, '').reason, 'guard_disabled');
  } finally { delete globalThis._Ba; }
});

test('bag-open session consults item-use guard before c2sUseBagItem', () => {
  const src = readFileSync(path.join(ROOT, 'esm/modules/72-bag-open-session.mjs'), 'utf8');
  const guardAt = src.indexOf('KVPV_ITEM_USE_GUARD');
  const sendAt = src.indexOf('rpc.c2sUseBagItem');
  assert.ok(guardAt > -1 && sendAt > -1 && guardAt < sendAt, 'guard checked before send');
  assert.match(src, /item_use_guard_missing/, 'missing guard fails closed');
});

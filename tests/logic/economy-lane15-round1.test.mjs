/* Làn 15 vòng 1: kinh tế/tài nguyên.
 * - SMELT_GUARD config: giá trị hiện diện nhưng không hợp lệ (âm/Infinity/
 *   boolean/chuỗi rác) không được rơi về mặc định bậc 10/sao 1 (nới lỏng);
 *   không còn giá trị hợp lệ nào thì chặn hết (0). Chuỗi rỗng = chưa đặt.
 * - KVPV_ITEM_USE_GUARD: cổng dùng vật phẩm dùng chung — chặn KNB item,
 *   choice-box/no-touch, pháo hoa/que diêm, hộp tự chọn, id/uid được bảo vệ;
 *   vật phẩm thường vẫn qua. isFireworksItem không ném khi native lỗi.
 * - 21-quick-use phải hỏi guard này và fail-closed khi guard vắng mặt.
 *   node --test tests/logic/economy-lane15-round1.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

const mod = await load('00-spending-policy.mjs', '?lane15r1=1');
mod.initialize();
const guard = globalThis.KVPV_SMELT_GUARD;
const LOW = [101000, 1, 'u-low']; // bậc 1, sao 0 theo mã hoá id

function withConfig(daily, override, fn) {
  if (daily === undefined) delete globalThis.KVPV_DAILY;
  else globalThis.KVPV_DAILY = { config: daily };
  if (override === undefined) delete globalThis.KVPV_SMELT_GUARD_CONFIG;
  else globalThis.KVPV_SMELT_GUARD_CONFIG = override;
  try { return fn(); } finally {
    delete globalThis.KVPV_DAILY;
    delete globalThis.KVPV_SMELT_GUARD_CONFIG;
  }
}

test('smelt config present-but-invalid fails closed to 0, never widens to default', () => {
  withConfig({ smeltMaxStage: -1 }, undefined, () => {
    assert.equal(guard.config().maxStage, 0, 'negative daily config blocks all');
    assert.deepEqual(guard.filter([LOW]), []);
  });
  withConfig(undefined, { maxStage: Infinity }, () => {
    assert.equal(guard.config().maxStage, 0, 'Infinity override must not widen');
    assert.deepEqual(guard.filter([LOW]), []);
  });
  withConfig({ smeltMaxStar: 'rac' }, undefined, () => {
    assert.equal(guard.config().maxStar, 0, 'garbage star config blocks all');
  });
  withConfig(undefined, { maxStage: true }, () => {
    assert.equal(guard.config().maxStage, 0, 'boolean is not a stage limit');
  });
});

test('smelt config absent/empty still uses defaults; valid tighter value still wins', () => {
  withConfig(undefined, undefined, () => {
    assert.equal(guard.config().maxStage, 10);
    assert.deepEqual(guard.filter([LOW]), [LOW]);
  });
  withConfig({ smeltMaxStage: '' }, { maxStage: null }, () => {
    assert.equal(guard.config().maxStage, 10, 'empty/null means unset');
  });
  withConfig({ smeltMaxStage: 5 }, { maxStage: 'x' }, () => {
    assert.equal(guard.config().maxStage, 5, 'invalid override keeps tighter daily (lane9 pin)');
  });
  withConfig({ smeltMaxStage: '3' }, undefined, () => {
    assert.equal(guard.config().maxStage, 3, 'numeric string accepted');
  });
});

test('item-use guard blocks KNB, choice boxes, fireworks, protected; allows normal', () => {
  const use = globalThis.KVPV_ITEM_USE_GUARD;
  assert.ok(use && typeof use.check === 'function', 'KVPV_ITEM_USE_GUARD.check exists');
  assert.equal(use.check(90140001, 'KNB').blocked, true, 'KNB item never auto-used');
  assert.equal(use.check(39950155, 'Hộp quà').blocked, true, 'choice box blocked without bot-manager');
  assert.equal(use.check(11430001, '').blocked, true, 'no-touch material blocked');
  assert.equal(use.check(123, 'Que Diêm').blocked, true, 'fireworks match reserved');
  assert.equal(use.check(124, 'Hộp Quà Tự Chọn').blocked, true, 'self-choice box needs Abigail decision');
  assert.equal(use.check(125, 'Túi Nguyên Bảo').blocked, true, 'ingot bag blocked by name');
  assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'normal consumable allowed');
  withConfig({ smeltProtectedItemIds: [30230002], smeltProtectedUids: ['u-keep'] }, undefined, () => {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, true, 'protected id blocked');
    assert.equal(use.check(30230003, 'Túi EXP', 'u-keep').blocked, true, 'protected uid blocked');
  });
  assert.equal(use.check(0, '').blocked, true, 'unreadable id fails closed');
  assert.equal(use.check('x', '').blocked, true, 'non-numeric id fails closed');
});

test('isFireworksItem is throw-safe when native name lookup throws', () => {
  globalThis._et = { getNameById() { throw new Error('native boom'); } };
  try {
    assert.equal(guard.isFireworksItem(123), false);
    assert.equal(globalThis.KVPV_ITEM_USE_GUARD.check(30230002).blocked, false);
  } finally { delete globalThis._et; }
});

test('quick-use asks item-use guard and fails closed when it is missing', () => {
  const src = readFileSync(path.join(ROOT, 'esm/modules/21-quick-use.mjs'), 'utf8');
  assert.match(src, /KVPV_ITEM_USE_GUARD/, 'quick-use consults shared item-use guard');
  assert.match(src, /item_use_guard_missing/, 'missing guard blocks instead of passing');
});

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

test('smelt guard disabled: every row kept regardless of config/tier/star', () => {
  const HIGH = [1404000, 1, 'u-high']; // bậc 14, sao 3
  withConfig(undefined, undefined, () => {
    assert.deepEqual(guard.filter([LOW, HIGH]), [LOW, HIGH], 'high tier/star kept');
    assert.equal(guard.config().maxStage, undefined, 'no stage cap in config');
  });
  withConfig({ smeltMaxStage: -1, smeltMaxStar: 'rac' }, { maxStage: 0, maxStar: 0 }, () => {
    assert.deepEqual(guard.filter([HIGH]), [HIGH], 'legacy stage/star config ignored');
  });
  withConfig({ smeltProtectedUids: ['u-high'] }, undefined, () => {
    assert.deepEqual(guard.filter([LOW, HIGH]), [LOW, HIGH], 'guard disabled: protected uid also kept');
  });
  withConfig(undefined, undefined, () => {
    assert.deepEqual(guard.filter([[0, 1, 'u-bad'], [101000, 5, 'u-stack'], [90140001, 1, 'u-knb']]),
      [[0, 1, 'u-bad'], [101000, 5, 'u-stack'], [90140001, 1, 'u-knb']],
      'guard disabled: every row kept');
  });
});

test('item-use guard disabled: every check passes with guard_disabled', () => {
  const use = globalThis.KVPV_ITEM_USE_GUARD;
  assert.ok(use && typeof use.check === 'function', 'KVPV_ITEM_USE_GUARD.check exists');
  for (const [id, name] of [[90140001, 'KNB'], [39950155, 'Hộp quà'],
    [11430001, ''], [123, 'Que Diêm'], [124, 'Hộp Quà Tự Chọn'],
    [125, 'Túi Nguyên Bảo'], [30230002, 'Túi EXP'], [0, ''], ['x', '']]) {
    const r = use.check(id, name);
    assert.equal(r.blocked, false, `${id} ${name}`);
    assert.equal(r.reason, 'guard_disabled');
  }
  withConfig({ smeltProtectedItemIds: [30230002], smeltProtectedUids: ['u-keep'] }, undefined, () => {
    assert.equal(use.check(30230002, 'Túi EXP').blocked, false, 'disabled guard ignores protected id');
    assert.equal(use.check(30230003, 'Túi EXP', 'u-keep').blocked, false, 'disabled guard ignores protected uid');
  });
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

/* Làn 15 vòng 4:
 * - KVPV_SPENDING_POLICY / KVPV_SMELT_GUARD / KVPV_ITEM_USE_GUARD trên
 *   window không bị gán đè bằng phép gán thường (property writable=false);
 *   initialize() lại (hot-reload) vẫn thay được qua defineProperty.
 * - 90430001 là EXP (getMoneyById trả _Y$[5], làn 17 xác nhận), không phải
 *   tiền tệ: gỡ khỏi currency block, 13 id tiền tệ còn lại vẫn chặn.
 *   node --test tests/logic/economy-lane15-round4.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('economy policies cannot be overwritten by plain assignment', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r4=1');
  mod.initialize();
  const policy = globalThis.KVPV_SPENDING_POLICY;
  const smelt = globalThis.KVPV_SMELT_GUARD;
  const use = globalThis.KVPV_ITEM_USE_GUARD;
  try { globalThis.KVPV_SPENDING_POLICY = { allowKNB: true }; } catch (_) {}
  try { globalThis.KVPV_SMELT_GUARD = { filter: rows => rows }; } catch (_) {}
  try { globalThis.KVPV_ITEM_USE_GUARD = { check: () => ({ blocked: false }) }; } catch (_) {}
  assert.equal(globalThis.KVPV_SPENDING_POLICY, policy, 'spending policy not replaced');
  assert.equal(globalThis.KVPV_SPENDING_POLICY.allowKNB, false);
  assert.equal(globalThis.KVPV_SMELT_GUARD, smelt, 'smelt guard not replaced');
  assert.equal(globalThis.KVPV_ITEM_USE_GUARD, use, 'item-use guard not replaced');
  // Hot-reload re-initialize still installs fresh guards.
  mod.initialize();
  assert.notEqual(globalThis.KVPV_SPENDING_POLICY, policy, 're-init replaces via defineProperty');
  assert.equal(globalThis.KVPV_SPENDING_POLICY.allowKNB, false);
});

test('EXP id 90430001 is not currency; guard disabled allows item use', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r4=2');
  mod.initialize();
  const use = globalThis.KVPV_ITEM_USE_GUARD;
  assert.equal(use.check(90430001, 'EXP').blocked, false, 'EXP item usable');
  assert.ok(!use.currencies.includes(90430001));
  assert.equal(use.currencies.length, 13);
  assert.equal(use.check(90140001, '').blocked, false, 'guard disabled allows KNB id');
  assert.equal(use.check(90140001, '').reason, 'guard_disabled');
  assert.equal(use.check(94150001, '').blocked, false, 'guard disabled allows Tien Ngoc id');
});

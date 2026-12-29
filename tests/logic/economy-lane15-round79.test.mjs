/* Tình huống vòng 79: túi đầy, ứng viên dung luyện toàn stack>1/sao cao/
 * protected + choice-box trong túi. Guard giữ hết, không nới vì túi đầy.
 *   node --test tests/logic/economy-lane15-round79.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
const mod = await import(pathToFileURL(
  path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?r79=1');
mod.initialize();
test('bag-full: smelt guard disabled keeps every native-eligible row, item guard disabled', () => {
  const smelt = globalThis.KVPV_SMELT_GUARD;
  assert.deepEqual(smelt.filter([[101000, 5, 'stack5']]), [[101000, 5, 'stack5']]);
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  const r = item.check(39950155, 'Hộp Chọn Đồ', 'u1');
  assert.equal(r.blocked, false);
  assert.equal(r.reason, 'guard_disabled');
  const hints = globalThis.KVPV_SPENDING_POLICY.status().plannerHints;
  assert.equal(hints.bagFullPolicy, 'smelt_all_native_eligible');
});

test('scenario: daily trial stuck never enables KNB inspire', () => {
  const p = globalThis.KVPV_SPENDING_POLICY;
  for (const map of [0, 3001, 9999, 'x', null])
    assert.equal(p.canDailyInspireKNB(map), false);
  assert.equal(p.allowKNB, false);
});

test('scenario: expiring free reward claimed free, never pay to extend', () => {
  const hints = globalThis.KVPV_SPENDING_POLICY.status().plannerHints;
  assert.equal(hints.claimDeadlinePolicy,
    'free_claim_before_expiry_never_pay_to_extend');
  assert.equal(hints.allowKNB, false);
});

test('scenario: guard disabled keeps all rows including duplicates', () => {
  const smelt = globalThis.KVPV_SMELT_GUARD;
  const out = smelt.filter([[101000, 1, 'junk'], [1500000, 1, 'high-stage'],
    [101000, 1, 'junk']]);
  assert.deepEqual(out.map(r => r[2]), ['junk', 'high-stage', 'junk']);
});

test('scenario: material short by one, farm/wait never buy', () => {
  const hints = globalThis.KVPV_SPENDING_POLICY.status().plannerHints;
  assert.equal(hints.materialShortPolicy, 'farm_or_wait_never_buy_missing');
});

test('scenario: item guard disabled allows both, reason guard_disabled', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  const a = item.check(30230002, 'Quà Nạp Tích Lũy');
  const b = item.check(30230002, 'Túi EXP');
  assert.equal(a.blocked, false);
  assert.equal(a.reason, 'guard_disabled');
  assert.equal(b.blocked, false);
});

test('scenario: stale balance cannot sway disabled guard', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  const r = item.check(90140001, 'Nguyên Bảo');
  assert.equal(r.blocked, false);
  assert.equal(r.reason, 'guard_disabled');
  assert.equal(globalThis.KVPV_SPENDING_POLICY.allowKNB, false);
});

test('round131: choice containers pass through disabled item guard', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Lì Xì Chọn', 'Thẻ Chọn Đồ', 'Vé Chọn'])
    assert.equal(item.check(30230002, n, 'u').blocked, false, n);
  for (const n of ['Bình EXP', 'Đá Cường Hoá', 'Vé Săn Boss'])
    assert.equal(item.check(30230002, n, 'u').blocked, false, n);
});

test('round133: more choice containers pass through disabled item guard', () => {
  const item = globalThis.KVPV_ITEM_USE_GUARD;
  for (const n of ['Bùa Chọn Đồ', 'Phù Chọn', 'Lệnh Chọn Đồ', 'Sách Chọn', 'Cẩm Nang Chọn'])
    assert.equal(item.check(30230002, n, 'u').blocked, false, n);
  assert.equal(item.check(30230002, 'Bùa Hộ Mệnh', 'u').blocked, false);
});

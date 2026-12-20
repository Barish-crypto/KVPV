import assert from 'node:assert/strict';
import test from 'node:test';
import { auditCoverage } from './coverage-audit.mjs';
import { explainReason } from './why-panel.mjs';

test('audit đếm đúng mã phân biệt, lượt và unknown', () => {
  const audit = auditCoverage([
    "reason:'waiting_server_ack' reason:'waiting_server_ack'",
    "reason:'waiting_something_new_xyz' reason:'quest_first_clear'",
  ]);
  assert.equal(audit.distinct, 3);
  assert.equal(audit.refs, 4);
  assert.equal(audit.coveredRefs, 3);
  assert.equal(audit.refsPct, 75);
  assert.deepEqual(audit.unknown, [{ code: 'waiting_something_new_xyz', count: 1 }]);
});

test('pin vòng 11: từ điển ghép dịch mã chưa từng gặp, từ lạ vẫn unknown', () => {
  // Mã ghép từ từ đã biết nhưng không có trong bảng dịch tay/mẫu hậu tố.
  const composed = explainReason('waiting_safe_tomb_boss_context');
  assert.equal(composed.category, 'normal');
  assert.match(composed.text, /an toàn/);
  assert.match(composed.text, /boss/);
  assert.equal(explainReason('waiting_bag_slots').category, 'normal');
  assert.equal(explainReason('waiting_zzz_unknown_word').category, 'unknown');
});

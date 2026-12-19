import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDailyReport, demoSnapshot, formatDurationVi, maskActorId } from './daily-report.mjs';

const NOW = Date.parse('2026-12-20T01:00:00+07:00');
const at = (minutes) => new Date(NOW + minutes * 60000).toISOString();

test('đếm đúng trạng thái, unknown không tính là xong', () => {
  const report = buildDailyReport({
    generatedAt: at(0),
    tasks: [
      { label: 'A', state: 'done' },
      { label: 'B', state: 'running' },
      { label: 'C', state: 'blocked', detail: 'túi đầy' },
      { label: 'D', state: 'weird-state' },
      { label: 'E' },
    ],
  }, { now: NOW });
  assert.deepEqual(report.counts, { total: 5, done: 1, running: 1, waiting: 0, blocked: 1, skipped: 0, unknown: 2 });
  assert.match(report.markdown, /chưa rõ 2/);
  assert.match(report.markdown, /không tính là đã xong/);
});

test('việc còn lại: quá hạn trước, rồi hạn gần, rồi ưu tiên', () => {
  const report = buildDailyReport({
    generatedAt: at(0),
    tasks: [
      { label: 'Hạn xa P1', state: 'waiting', priority: 1, deadlineAt: at(300) },
      { label: 'Quá hạn', state: 'waiting', priority: 3, deadlineAt: at(-30) },
      { label: 'Kẹt không hạn', state: 'blocked', priority: 3 },
      { label: 'Hạn gần P3', state: 'waiting', priority: 3, deadlineAt: at(60) },
      { label: 'Hạn gần P1', state: 'running', priority: 1, deadlineAt: at(60) },
      { label: 'Xong rồi', state: 'done', deadlineAt: at(-999) },
    ],
  }, { now: NOW });
  assert.deepEqual(
    report.remaining.map((t) => t.label),
    ['Quá hạn', 'Kẹt không hạn', 'Hạn gần P1', 'Hạn gần P3', 'Hạn xa P1'],
  );
  assert.equal(report.overdue.length, 1);
  assert.match(report.markdown, /quá hạn 30 phút/);
});

test('cảnh báo: dữ liệu cũ, build lệch, chờ duyệt, quarantine, chưa nhận diện', () => {
  const report = buildDailyReport({
    generatedAt: at(-90),
    actor: { recognized: false, isDead: true },
    build: {
      disk: 'aaaaaaaaaaaa1111',
      running: 'bbbbbbbbbbbb2222',
      pending: 'cccccccccccc3333',
      failed: { sha: 'dddddddddddd4444', reason: 'test fail' },
    },
    tasks: [],
  }, { now: NOW });
  const text = report.warnings.join('\n');
  assert.match(text, /Dữ liệu đã cũ 1 giờ 30 phút/);
  assert.match(text, /khác build đang chạy/);
  assert.match(text, /chờ phê duyệt/);
  assert.match(text, /quarantine: test fail/);
  assert.match(text, /Chưa nhận diện/);
  assert.match(text, /đang chết/);
});

test('snapshot rỗng/thiếu trường không crash và không bịa trạng thái', () => {
  for (const snap of [undefined, null, {}, { tasks: 'nope' }, { tasks: [null, 42] }]) {
    const report = buildDailyReport(snap, { now: NOW });
    assert.match(report.markdown, /Báo cáo ngày KVPV/);
  }
  const empty = buildDailyReport({}, { now: NOW });
  assert.match(empty.markdown, /Chưa có dữ liệu việc/);
  assert.match(empty.markdown, /không có mốc thời gian/);
});

test('redact che ID nhân vật, mặc định giữ nguyên cho báo cáo riêng', () => {
  const snap = { generatedAt: at(0), actor: { id: '123456789', name: 'Mẫu' }, tasks: [] };
  assert.match(buildDailyReport(snap, { now: NOW }).markdown, /ID 123456789/);
  const redacted = buildDailyReport(snap, { now: NOW, redact: true }).markdown;
  assert.match(redacted, /ID \*\*\*789/);
  assert.doesNotMatch(redacted, /123456/);
  assert.equal(maskActorId('12'), '***');
});

test('hàng đợi và lỗi hiện kèm lý do', () => {
  const report = buildDailyReport({
    generatedAt: at(0),
    queue: { holder: 'Daily', waiting: [{ label: 'Farm', reason: 'nhường daily' }] },
    errors: [{ module: '60-quiz-auto', message: 'chưa kết nối file', count: 3 }],
    tasks: [],
  }, { now: NOW });
  assert.match(report.markdown, /Đang giữ lượt: Daily/);
  assert.match(report.markdown, /Chờ: Farm — nhường daily/);
  assert.match(report.markdown, /60-quiz-auto: chưa kết nối file \(×3\)/);
});

test('formatDurationVi và demo snapshot chạy được', () => {
  assert.equal(formatDurationVi(30 * 60000), '30 phút');
  assert.equal(formatDurationVi(150 * 60000), '2 giờ 30 phút');
  assert.equal(formatDurationVi(26 * 3600000), '1 ngày 2 giờ');
  const demo = buildDailyReport(demoSnapshot(NOW), { now: NOW });
  assert.equal(demo.counts.total, 5);
  assert.equal(demo.blocked.length, 1);
});

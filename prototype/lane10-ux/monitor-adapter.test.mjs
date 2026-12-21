import assert from 'node:assert/strict';
import test from 'node:test';
import { demoMonitorPayload, fromMonitorExport, actorSummaryLines, actorDigest, digestDiff } from './monitor-adapter.mjs';
import { runAll } from './unified-snapshot.mjs';

const NOW = Date.parse('2026-12-20T12:00:00+07:00');

test('adapter ánh xạ đúng hình dạng xuất thật của monitor', () => {
  const adapted = fromMonitorExport(demoMonitorPayload(NOW));
  assert.equal(adapted.snapshot.build.running, '881d7494e399');
  assert.equal(adapted.snapshot.build.disk, '881d7494e399');
  assert.equal(adapted.snapshot.actor.recognized, true);
  assert.equal(adapted.snapshot.actor.isDead, false);
  assert.equal(adapted.snapshot.queue.holder, 'daily');
  assert.equal(adapted.mapped.length, 7);
  assert.equal(adapted.coveragePct, 47);
});

test('trường monitor không xuất: missing rõ ràng, module báo unknown không bịa', () => {
  const adapted = fromMonitorExport(demoMonitorPayload(NOW));
  for (const field of ['daily.remaining', 'quiz.answerCount', 'events', 'session.samples']) {
    assert.ok(adapted.missing.includes(field), field);
  }
  const all = runAll(adapted.snapshot, { now: NOW });
  assert.equal(all.results.session.verdict, 'unknown');
  assert.equal(all.results.quizBackup.action, 'connect_file_once');
});

test('payload rỗng/không rows: độ phủ 0, không crash', () => {
  assert.equal(fromMonitorExport({}).coveragePct, 0);
  assert.equal(fromMonitorExport(null).coveragePct, 0);
});

test('pin vòng 15: monitor xuất đủ 8 trường đặc tả thì độ phủ 15/15', () => {
  const payload = demoMonitorPayload(NOW);
  Object.assign(payload.rows[0], {
    dailyRemaining: 5, dailyRunning: 1,
    quizAnswerCount: 321, quizFileState: 'connected',
    events: [{ name: 'Quiz', startAt: NOW, endAt: NOW + 1800000, autoEnterAllowed: true }],
    sessionSamples: [
      { at: NOW - 3600000, tasksDone: 10, errors: 0, touches: 1 },
      { at: NOW, tasksDone: 22, errors: 0, touches: 1 },
    ],
    governorLevel: 0, profileSynced: true,
  });
  const adapted = fromMonitorExport(payload);
  assert.equal(adapted.coveragePct, 100);
  assert.deepEqual(adapted.missing, []);
  const all = runAll(adapted.snapshot, { now: NOW });
  assert.equal(all.results.session.verdict, 'ok');
  assert.notEqual(all.results.quizBackup.action, 'connect_file_once');
});

test('snapshot copy 1 nhân vật (không bọc rows) cũng đọc được', () => {
  const payload = demoMonitorPayload(NOW);
  const single = { at: NOW, ...payload.rows[0] };
  const adapted = fromMonitorExport(single);
  assert.equal(adapted.snapshot.build.running, '881d7494e399');
});

test('pin vòng 19: dòng theo nhân vật, cần chú ý nhất lên đầu, không lộ actor id', () => {
  const payload = demoMonitorPayload(NOW);
  payload.rows = [
    { ...payload.rows[0], actor: 'secret-1', name: 'Ổn', isDead: false },
    { ...payload.rows[0], actor: 'secret-2', name: 'Chết', isDead: true },
    { ...payload.rows[0], actor: 'secret-3', name: 'Lệch build', buildId: 'oldbuild1234' },
  ];
  const lines = actorSummaryLines(payload);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].name, 'Chết');
  assert.match(lines[0].line, /ĐÃ CHẾT/);
  assert.equal(lines[1].name, 'Lệch build');
  assert.match(lines[1].line, /build lệch/);
  for (const { line } of lines) assert.ok(!line.includes('secret-'), line);
  assert.deepEqual(actorSummaryLines({}), []);
});

test('pin vòng 20: digest một đoạn, đầu đoạn đếm cần chú ý, trần 500 ký tự', () => {
  const payload = demoMonitorPayload(NOW);
  payload.rows = Array.from({ length: 6 }, (_, i) => ({
    ...payload.rows[0], actor: `a${i}`, name: `NV${i}`,
    isDead: i === 0, buildId: i === 1 ? 'oldbuild1234' : payload.rows[0].buildId,
  }));
  const digest = actorDigest(payload);
  assert.ok(digest.startsWith('6 nhân vật, 2 cần chú ý.'), digest);
  assert.match(digest, /ĐÃ CHẾT/);
  assert.match(digest, /và 3 nhân vật còn lại/);
  assert.ok(digest.length <= 500, digest);
  assert.equal(actorDigest({}), 'Chưa có nhân vật nào trong snapshot monitor.');
});

test('pin vòng 21: digest diff chỉ nêu thay đổi', () => {
  const prev = demoMonitorPayload(NOW);
  prev.rows = [{ ...prev.rows[0], name: 'A' }, { ...prev.rows[0], name: 'B' }];
  const curr = demoMonitorPayload(NOW);
  curr.rows = [{ ...curr.rows[0], name: 'A', isDead: true }, { ...curr.rows[0], name: 'C' }];
  const diff = digestDiff(prev, curr);
  assert.match(diff, /A: mức chú ý/);
  assert.match(diff, /C: mới xuất hiện/);
  assert.match(diff, /B: không còn/);
  assert.equal(digestDiff(prev, prev), 'Không thay đổi so với kỳ trước.');
});

test('pin vòng 26-27: ngân sách hiệu năng digest/diff 20 nhân vật', () => {
  const payload = demoMonitorPayload(NOW);
  payload.rows = Array.from({ length: 20 }, (_, i) => ({ ...payload.rows[0], name: `NV${i}` }));
  const start = performance.now();
  for (let i = 0; i < 50; i += 1) { actorDigest(payload); digestDiff(payload, payload); }
  const perPair = (performance.now() - start) / 50;
  assert.ok(perPair < 100, `digest+diff ${perPair.toFixed(2)}ms/cặp vượt ngân sách 100ms`);
});

test('pin vòng 31: chạm nhiều không xếp trên chết/lệch build', () => {
  const payload = demoMonitorPayload(NOW);
  const many = { ...payload.rows[0], name: 'Nhiều chạm', quizAnswerCount: 321, quizFileState: 'not_connected' };
  payload.rows = [
    many,
    { ...payload.rows[0], name: 'Lệch build', buildId: 'oldbuild1234' },
    { ...payload.rows[0], name: 'Chết', isDead: true },
  ];
  const lines = actorSummaryLines(payload);
  assert.equal(lines[0].name, 'Chết');
  assert.equal(lines[1].name, 'Lệch build');
  assert.ok(lines[2].severity <= 40, `severity chạm ${lines[2].severity} vượt trần 40`);
});

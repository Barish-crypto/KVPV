import assert from 'node:assert/strict';
import test from 'node:test';
import { demoMonitorPayload, fromMonitorExport } from './monitor-adapter.mjs';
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

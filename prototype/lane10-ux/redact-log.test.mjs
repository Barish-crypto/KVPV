import assert from 'node:assert/strict';
import test from 'node:test';
import { demoLog, redactLog } from './redact-log.mjs';

test('che account/distinct/gg_id, giữ nội dung chẩn đoán', () => {
  const { text, redactions } = redactLog(demoLog());
  assert.doesNotMatch(text, /123456789012345678/);
  assert.doesNotMatch(text, /aaaaaaaa-bbbb/);
  assert.doesNotMatch(text, /abcdef0123456789/);
  assert.match(text, /quest_first_unknown_remaining_work/);
  assert.match(text, /unknown_scene_2412_type_64 #2412/);
  assert.match(text, /Lv980/);
  assert.ok(redactions >= 3);
});

test('số ngắn chẩn đoán (panel/scene/cấp) không bị che oan', () => {
  const { text, redactions } = redactLog('panel 903 scene 2412 Lv980 build 5527464c2adb red 1493');
  assert.equal(text, 'panel 903 scene 2412 Lv980 build 5527464c2adb red 1493');
  assert.equal(redactions, 0);
});

test('token/email/uuid rời cũng bị che; text rỗng không crash', () => {
  const { text } = redactLog('token=abc123 mail a.b@example.com id 11111111-2222-3333-4444-555555555555');
  assert.doesNotMatch(text, /abc123|a\.b@example|11111111-2222/);
  assert.deepEqual(redactLog(''), { text: '', redactions: 0 });
  assert.deepEqual(redactLog(undefined), { text: '', redactions: 0 });
});

test('pin vòng 28: ngân sách redactLog log 5478 dòng', () => {
  const log = Array.from({ length: 5478 }, (_, i) =>
    `[KVPV] ${i} {"#account_id":"123456789012345678"} gg_id=abcdef0123456789`).join('\n');
  const start = performance.now();
  const out = redactLog(log);
  const ms = performance.now() - start;
  assert.equal(out.redactions, 5478 * 2);
  assert.ok(ms < 2000, `redactLog ${ms.toFixed(1)}ms vượt ngân sách 2000ms`);
});

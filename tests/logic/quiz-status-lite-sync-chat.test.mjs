/* Quiz statusLite lacked syncChat.
 *   node --test tests/logic/quiz-status-lite-sync-chat.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite syncChat', () => {
  assert.match(src, /nativeSelected:\[0,1\]\.includes\(model\(\)\?\.selAnswerNo\)\?model\(\)\.selAnswerNo:null,syncChat:!!model\(\)\?\.getSyncChat\?\.\(\)[,}]/);
});

/* Quiz statusLite lacked fileWrites.
 *   node --test tests/logic/quiz-status-lite-file-writes.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite fileWrites', () => {
  assert.match(src, /savedWrites:S\.savedWrites,fileWrites:S\.fileWrites[,}]/);
});

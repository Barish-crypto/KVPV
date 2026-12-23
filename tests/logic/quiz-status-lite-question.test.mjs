/* Quiz statusLite lacked question.
 *   node --test tests/logic/quiz-status-lite-question.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite question', () => {
  assert.match(src, /legacyUnverified:legacy\.size,question:S\.question[,}]/);
});

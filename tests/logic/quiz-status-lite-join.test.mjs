/* Quiz statusLite lacked joinAttempts.
 *   node --test tests/logic/quiz-status-lite-join.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite joinAttempts', () => {
  assert.match(src, /sessionWrong:S\.session\.wrong,joinAttempts:/);
});

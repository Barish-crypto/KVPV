/* Quiz statusLite lacked fileError.
 *   node --test tests/logic/quiz-status-lite-file-error.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite fileError', () => {
  assert.match(src, /lastError:S\.error,fileError:S\.fileError[,}]/);
});

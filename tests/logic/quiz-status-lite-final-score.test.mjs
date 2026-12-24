/* Quiz statusLite lacked finalScore.
 *   node --test tests/logic/quiz-status-lite-final-score.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite finalScore', () => {
  assert.match(src, /syncChat:!!model\(\)\?\.getSyncChat\?\.\(\),finalScore:Number\(model\(\)\?\.finalScore\)\|\|0[,}]/);
});

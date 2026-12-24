/* Quiz statusLite lacked finalAccuracy.
 *   node --test tests/logic/quiz-status-lite-final-accuracy.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite finalAccuracy', () => {
  assert.match(src, /finalScore:Number\(model\(\)\?\.finalScore\)\|\|0,finalAccuracy:Number\(model\(\)\?\.finalAccuracy\)\|\|0[,}]/);
});

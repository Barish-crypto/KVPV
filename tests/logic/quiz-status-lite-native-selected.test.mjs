/* Quiz statusLite lacked nativeSelected.
 *   node --test tests/logic/quiz-status-lite-native-selected.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite nativeSelected', () => {
  assert.match(src, /nxtQstWaitMs:Number\(model\(\)\?\.nxtQstWaitTm\)\|\|null,nativeSelected:\[0,1\]\.includes\(model\(\)\?\.selAnswerNo\)\?model\(\)\.selAnswerNo:null[,}]/);
});

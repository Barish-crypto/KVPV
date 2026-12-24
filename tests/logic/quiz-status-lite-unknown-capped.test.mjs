/* Quiz statusLite lacked unknownCapped.
 *   node --test tests/logic/quiz-status-lite-unknown-capped.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite unknownCapped', () => {
  assert.match(src, /continueAfterRewardLimit:true,unknownCapped:S\.unknown\.size>=50[,}]/);
});

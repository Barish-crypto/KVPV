/* Quiz statusLite lacked doneRewardQuestions.
 *   node --test tests/logic/quiz-status-lite-done-reward.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite doneRewardQuestions', () => {
  assert.match(src, /unknownSeen:S\.unknown\.size,doneRewardQuestions:Number\(model\(\)\?\.getDoneRwdQNum\?\.\(\)\)\|\|0[,}]/);
});

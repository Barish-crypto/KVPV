/* Quiz statusLite lacked leftHookMs.
 *   node --test tests/logic/quiz-status-lite-left-hook.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite leftHookMs', () => {
  assert.match(src, /doneRewardQuestions:Number\(model\(\)\?\.getDoneRwdQNum\?\.\(\)\)\|\|0,leftHookMs:Number\(model\(\)\?\.getLeftHookTime\?\.\(\)\)\|\|0[,}]/);
});

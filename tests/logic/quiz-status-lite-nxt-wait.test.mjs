/* Quiz statusLite lacked nxtQstWaitMs.
 *   node --test tests/logic/quiz-status-lite-nxt-wait.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite nxtQstWaitMs', () => {
  assert.match(src, /followRank:\(\(\)=>\{const f=model\(\)\?\.getFollowId\?\.\(actor\);return f\?Number\(model\(\)\?\.getRank\?\.\(f\)\)\|\|0:0;\}\)\(\),nxtQstWaitMs:Number\(model\(\)\?\.nxtQstWaitTm\)\|\|null[,}]/);
});

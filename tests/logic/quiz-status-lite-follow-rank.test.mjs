/* Quiz statusLite lacked followRank.
 *   node --test tests/logic/quiz-status-lite-follow-rank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite followRank', () => {
  assert.match(src, /leftDoubleMs:Number\(model\(\)\?\.getLeftDoubleTime\?\.\(\)\)\|\|0,followRank:\(\(\)=>\{const f=model\(\)\?\.getFollowId\?\.\(actor\);return f\?Number\(model\(\)\?\.getRank\?\.\(f\)\)\|\|0:0;\}\)\(\)[,}]/);
});

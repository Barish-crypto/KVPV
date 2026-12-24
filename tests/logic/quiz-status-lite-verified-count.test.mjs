/* Quiz statusLite lacked verifiedCount.
 *   node --test tests/logic/quiz-status-lite-verified-count.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite verifiedCount', () => {
  assert.match(src, /unknownCapped:S\.unknown\.size>=50,verifiedCount:verified\.size[,}]/);
});

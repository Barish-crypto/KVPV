/* Quiz statusLite lacked seenTotal.
 *   node --test tests/logic/quiz-status-lite-seen-total.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite seenTotal', () => {
  assert.match(src, /verifiedCount:verified\.size,seenTotal:verified\.size\+S\.unknown\.size[,}]/);
});

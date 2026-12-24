/* Quiz statusLite lacked unknownSeen.
 *   node --test tests/logic/quiz-status-lite-unknown-seen.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite unknownSeen', () => {
  assert.match(src, /seenTotal:verified\.size\+S\.unknown\.size,unknownSeen:S\.unknown\.size[,}]/);
});

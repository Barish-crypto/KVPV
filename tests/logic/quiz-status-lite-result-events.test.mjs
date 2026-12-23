/* Quiz statusLite lacked resultEvents.
 *   node --test tests/logic/quiz-status-lite-result-events.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite resultEvents', () => {
  assert.match(src, /unknownPolicy:'wait_no_guess',resultEvents:typeof W\._Sa\?\.notify\?\.on==='function'[,}]/);
});

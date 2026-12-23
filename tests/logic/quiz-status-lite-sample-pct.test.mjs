/* Quiz statusLite lacked samplePct.
 *   node --test tests/logic/quiz-status-lite-sample-pct.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite samplePct', () => {
  assert.match(src, /,sampleNeeded:[^}]*,samplePct:/);
});

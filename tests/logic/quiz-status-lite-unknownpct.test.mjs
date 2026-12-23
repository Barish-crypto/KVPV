/* Quiz statusLite lacked unknownPct.
 *   node --test tests/logic/quiz-status-lite-unknownpct.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite unknownPct', () => {
  assert.match(src, /bankCoveragePct:[^}]*,unknownPct:/);
});

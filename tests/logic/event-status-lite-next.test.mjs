/* statusLite lacked next-window/turns for planner timing.
 *   node --test tests/logic/event-status-lite-next.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('statusLite next timing', () => {
  assert.match(read('60-quiz-auto.mjs'), /minutesUntilNextWindow:minutesUntilNextWindow\(\)/);
  assert.match(read('65-marry-arena.mjs'), /remainTurns:/);
});

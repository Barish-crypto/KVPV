/* Planner/radar polls status often; quiz/arena/event only exposed the
 * heavy status(). Add cheap statusLite with reason + planner fields.
 *   node --test tests/logic/event-status-lite.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('statusLite exposed', () => {
  assert.match(read('60-quiz-auto.mjs'), /statusLite/);
  assert.match(read('65-marry-arena.mjs'), /statusLite/);
  assert.match(read('05-event-manager.mjs'), /statusLite/);
});

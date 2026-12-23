/* statusLite lacked ready/running, planner could not tell active work.
 *   node --test tests/logic/event-status-lite-running.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('statusLite running/ready', () => {
  assert.match(read('05-event-manager.mjs'), /ready:st\.ready/);
  assert.match(read('60-quiz-auto.mjs'), /running:inside\(\)/);
  assert.match(read('65-marry-arena.mjs'), /running:!!S\.pending/);
});

/* Diet Tho fallback (80) and Thien The (14) entry ignored a 62 hold for
 * another big event.
 *   node --test tests/logic/event-diet-thienthe-hold.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('diet/thien-the yield other-event hold', () => {
  assert.match(read('80-diet-tho-hao-auto.mjs'), /waiting_event_hold/);
  assert.match(read('14-eight-floor.mjs'), /waiting_event_hold/);
});

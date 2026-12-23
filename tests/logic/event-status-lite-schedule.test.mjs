/* Event statusLite lacked scheduleOnlyEvents.
 *   node --test tests/logic/event-status-lite-schedule.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite scheduleOnlyEvents', () => {
  assert.match(src, /totalEvents:st\.totalEvents,scheduleOnlyEvents:st\.scheduleOnlyEvents/);
});

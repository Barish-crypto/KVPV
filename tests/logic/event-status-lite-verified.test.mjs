/* Event statusLite lacked verifiedAutoEvents.
 *   node --test tests/logic/event-status-lite-verified.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite verifiedAutoEvents', () => {
  assert.match(src, /scheduleOnlyEvents:st\.scheduleOnlyEvents,verifiedAutoEvents:st\.verifiedAutoEvents/);
});

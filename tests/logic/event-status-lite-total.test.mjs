/* Event statusLite lacked totalEvents.
 *   node --test tests/logic/event-status-lite-total.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite totalEvents', () => {
  assert.match(src, /executableEvents:st\.executableEvents,totalEvents:st\.totalEvents/);
});

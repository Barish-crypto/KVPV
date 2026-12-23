/* Event statusLite lacked inactiveEvents.
 *   node --test tests/logic/event-status-lite-inactive.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite inactiveEvents', () => {
  assert.match(src, /activePct:st\.activePct,inactiveEvents:st\.inactiveEvents/);
});

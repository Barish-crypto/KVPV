/* Event statusLite lacked urgency.
 *   node --test tests/logic/event-status-lite-urgency.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite urgency', () => {
  assert.match(src, /confidence:st\.confidence,urgency:st\.urgency/);
});

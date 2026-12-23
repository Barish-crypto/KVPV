/* Event statusLite lacked expectedValue.
 *   node --test tests/logic/event-status-lite-ev.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite expectedValue', () => {
  assert.match(src, /urgency:st\.urgency,expectedValue:st\.expectedValue/);
});

/* Event statusLite lacked lastError.
 *   node --test tests/logic/event-status-lite-last-error.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite lastError', () => {
  assert.match(src, /plannerPriority:st\.plannerPriority,lastError:st\.lastError\};\}/);
});

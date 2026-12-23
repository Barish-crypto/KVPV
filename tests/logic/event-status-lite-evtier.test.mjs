/* Event statusLite lacked evTier.
 *   node --test tests/logic/event-status-lite-evtier.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite evTier', () => {
  assert.match(src, /expectedValue:st\.expectedValue,evTier:st\.evTier/);
});

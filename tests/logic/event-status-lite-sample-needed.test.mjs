/* Event statusLite lacked sampleNeeded.
 *   node --test tests/logic/event-status-lite-sample-needed.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite sampleNeeded', () => {
  assert.match(src, /sampleEnough:st\.sampleEnough,sampleNeeded:st\.sampleNeeded/);
});

/* Event statusLite lacked sampleEnough.
 *   node --test tests/logic/event-status-lite-sample.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite sampleEnough', () => {
  assert.match(src, /idle:st\.idle,sampleEnough:st\.sampleEnough/);
});

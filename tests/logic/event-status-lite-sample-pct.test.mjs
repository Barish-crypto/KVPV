/* Event statusLite lacked samplePct.
 *   node --test tests/logic/event-status-lite-sample-pct.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite samplePct', () => {
  assert.match(src, /sampleNeeded:st\.sampleNeeded,samplePct:st\.samplePct/);
});

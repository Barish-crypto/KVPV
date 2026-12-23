/* Event statusLite lacked activePct.
 *   node --test tests/logic/event-status-lite-activepct.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite activePct', () => {
  assert.match(src, /traceEvents:st\.traceEvents,activePct:st\.activePct/);
});

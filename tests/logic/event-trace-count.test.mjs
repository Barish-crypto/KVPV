/* status.traceEvents was hardcoded 1 instead of counting trace mode.
 *   node --test tests/logic/event-trace-count.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('traceEvents counted', () => {
  assert.doesNotMatch(src, /traceEvents:1,/);
  assert.match(src, /else if\(x\.mode==='trace'\)trace\+\+/);
  assert.match(src, /traceEvents:trace,/);
});

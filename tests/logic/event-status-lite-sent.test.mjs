/* Event statusLite lacked sent/errors counters.
 *   node --test tests/logic/event-status-lite-sent.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite sent/errors', () => {
  assert.match(src, /nextEvent:st\.nextEvent,sent:st\.sent,errors:st\.errors/);
});

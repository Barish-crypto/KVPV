/* 62 statusLite eventEntry lacked lastReason.
 *   node --test tests/logic/event-priority-status-lite-entry-reason.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry lastReason', () => {
  assert.match(src, /attempts:S\.entry\.attempts,lastReason:S\.entry\.lastReason[,}]/);
});

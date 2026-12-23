/* 62 statusLite eventEntry lacked maxAttempts.
 *   node --test tests/logic/event-priority-status-lite-entry-max.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry maxAttempts', () => {
  assert.match(src, /lastReason:S\.entry\.lastReason,maxAttempts:ENTRY\.maxAttempts[,}]/);
});

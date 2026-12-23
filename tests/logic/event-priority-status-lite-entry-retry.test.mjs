/* 62 statusLite eventEntry lacked nextRetryInMs.
 *   node --test tests/logic/event-priority-status-lite-entry-retry.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry nextRetryInMs', () => {
  assert.match(src, /maxAttempts:ENTRY\.maxAttempts,nextRetryInMs:/);
});

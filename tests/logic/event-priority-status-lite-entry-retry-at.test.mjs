/* 62 statusLite eventEntry lacked nextRetryAt.
 *   node --test tests/logic/event-priority-status-lite-entry-retry-at.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry nextRetryAt', () => {
  assert.match(src, /pendingSince:S\.entry\.pendingSince\|\|0,nextRetryAt:Number\.isFinite\(S\.entry\.nextRetryAt\)\?S\.entry\.nextRetryAt:null\}:null,/);
});

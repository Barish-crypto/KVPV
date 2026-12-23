/* 62 statusLite lacked timerActive.
 *   node --test tests/logic/event-priority-status-lite-timer.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite timerActive', () => {
  assert.match(src, /lastError:S\.lastError,timerActive:S\.timer!=null[,}]/);
});

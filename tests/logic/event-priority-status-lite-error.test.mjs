/* 62 statusLite lacked lastError for radar diagnosis.
 *   node --test tests/logic/event-priority-status-lite-error.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite lastError', () => {
  assert.match(src, /confirmedEvents:S\.confirmedEvents\|\|0,lastError:S\.lastError[,}]/);
});

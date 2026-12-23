/* 62 statusLite eventEntry lacked pendingSince.
 *   node --test tests/logic/event-priority-status-lite-entry-pending.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry pendingSince', () => {
  assert.match(src, /nextRetryInMs:[^}]*,pendingSince:S\.entry\.pendingSince\|\|0[,}]/);
});

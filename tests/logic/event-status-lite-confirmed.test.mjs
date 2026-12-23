/* 62 statusLite lacked confirmedEvents.
 *   node --test tests/logic/event-status-lite-confirmed.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite confirmedEvents', () => {
  assert.match(src, /exitRequests:S\.exitRequests,confirmedEvents:S\.confirmedEvents\|\|0/);
});

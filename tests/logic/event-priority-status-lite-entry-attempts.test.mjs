/* 62 statusLite eventEntry lacked attempts.
 *   node --test tests/logic/event-priority-status-lite-entry-attempts.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite eventEntry attempts', () => {
  assert.match(src, /eventEntry:S\.entry\?\{key:S\.entry\.key,attempts:S\.entry\.attempts[,}]/);
});

/* 62 statusLite lacked exitRequests for frontline diagnosis.
 *   node --test tests/logic/event-status-lite-exit.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite exitRequests', () => {
  assert.match(src, /eventEntry:S\.entry\?\{key:S\.entry\.key[^}]*\}:null,exitRequests:S\.exitRequests/);
});

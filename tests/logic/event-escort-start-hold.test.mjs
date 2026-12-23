/* Escort start (and e23 non-claim work) used isIdle with no event-hold
 * check, so it could start during a big-event reservation. Siege keeps
 * its own-hold allowance.
 *   node --test tests/logic/event-escort-start-hold.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('isIdle yields event hold except own siege hold', () => {
  assert.match(src, /isIdle=.*allowKey/);
  assert.match(src, /KVPV_EVENT_PRIORITY\?\.\hold/);
});

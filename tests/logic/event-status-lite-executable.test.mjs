/* Event statusLite lacked executableEvents.
 *   node --test tests/logic/event-status-lite-executable.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite executableEvents', () => {
  assert.match(src, /sent:st\.sent,errors:st\.errors,executableEvents:st\.executableEvents/);
});

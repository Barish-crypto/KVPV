/* Event statusLite lacked active flag.
 *   node --test tests/logic/event-status-lite-active.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite active', () => {
  assert.match(src, /skip:st\.skip,active:st\.active/);
});

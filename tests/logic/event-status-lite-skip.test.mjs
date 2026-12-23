/* Event statusLite lacked skip flag.
 *   node --test tests/logic/event-status-lite-skip.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite skip', () => {
  assert.match(src, /hold:st\.hold,skip:st\.skip/);
});

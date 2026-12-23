/* Event statusLite lacked hold flag.
 *   node --test tests/logic/event-status-lite-hold.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite hold', () => {
  assert.match(src, /go:st\.go,hold:st\.hold/);
});

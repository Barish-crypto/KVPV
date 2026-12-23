/* Event statusLite lacked idle flag.
 *   node --test tests/logic/event-status-lite-idle.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite idle', () => {
  assert.match(src, /active:st\.active,idle:st\.idle/);
});

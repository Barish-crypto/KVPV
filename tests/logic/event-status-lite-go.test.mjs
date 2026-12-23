/* Event statusLite lacked go.
 *   node --test tests/logic/event-status-lite-go.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite go', () => {
  assert.match(src, /plannerRank:st\.plannerRank,go:st\.go/);
});

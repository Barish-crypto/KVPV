/* Event statusLite lacked plannerRank.
 *   node --test tests/logic/event-status-lite-plannerrank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite plannerRank', () => {
  assert.match(src, /evTier:st\.evTier,plannerRank:st\.plannerRank/);
});

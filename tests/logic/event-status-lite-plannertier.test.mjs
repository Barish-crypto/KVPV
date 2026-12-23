/* Event statusLite lacked plannerTier.
 *   node --test tests/logic/event-status-lite-plannertier.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite plannerTier', () => {
  assert.match(src, /plannerScore:st\.plannerScore,plannerTier:st\.plannerTier/);
});

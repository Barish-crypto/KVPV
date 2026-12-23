/* Event statusLite lacked blocker.
 *   node --test tests/logic/event-status-lite-blocker.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite blocker', () => {
  assert.match(src, /nextStep:st\.nextStep,blocker:st\.blocker/);
});

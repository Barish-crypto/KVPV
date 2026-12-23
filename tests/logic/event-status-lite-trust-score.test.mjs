/* Event statusLite lacked trustScore.
 *   node --test tests/logic/event-status-lite-trust-score.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite trustScore', () => {
  assert.match(src, /plannerTrust:st\.plannerTrust,trustScore:st\.trustScore/);
});

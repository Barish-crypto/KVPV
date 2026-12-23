/* Event statusLite lacked readinessScore.
 *   node --test tests/logic/event-status-lite-readiness.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite readinessScore', () => {
  assert.match(src, /trustScore:st\.trustScore,readinessScore:st\.readinessScore/);
});

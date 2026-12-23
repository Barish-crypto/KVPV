/* Event statusLite lacked nextStep.
 *   node --test tests/logic/event-status-lite-next-step.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite nextStep', () => {
  assert.match(src, /plannerAction:st\.plannerAction,nextStep:st\.nextStep/);
});

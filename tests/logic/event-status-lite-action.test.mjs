/* Event statusLite lacked plannerAction.
 *   node --test tests/logic/event-status-lite-action.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite plannerAction', () => {
  assert.match(src, /readinessScore:st\.readinessScore,plannerAction:st\.plannerAction/);
});

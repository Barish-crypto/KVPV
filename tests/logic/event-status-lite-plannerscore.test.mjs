/* Event statusLite lacked plannerScore.
 *   node --test tests/logic/event-status-lite-plannerscore.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite plannerScore', () => {
  assert.match(src, /scheduleOnlyPct:st\.scheduleOnlyPct,plannerScore:st\.plannerScore/);
});

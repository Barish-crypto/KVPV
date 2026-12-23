/* Event statusLite lacked scheduleOnlyPct.
 *   node --test tests/logic/event-status-lite-schedulepct.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite scheduleOnlyPct', () => {
  assert.match(src, /executableCoveragePct:st\.executableCoveragePct,scheduleOnlyPct:st\.scheduleOnlyPct/);
});

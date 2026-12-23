/* Event statusLite lacked executableCoveragePct.
 *   node --test tests/logic/event-status-lite-coverage.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('statusLite executableCoveragePct', () => {
  assert.match(src, /inactiveEvents:st\.inactiveEvents,executableCoveragePct:st\.executableCoveragePct/);
});

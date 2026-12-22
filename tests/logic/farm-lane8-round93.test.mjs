/* Lane 8 round 93: summary.tqEntryPending so planner sees farm
 * is yielding movement to Thien Quan entry, not idle/hung.
 *   node --test tests/logic/farm-lane8-round93.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has tqEntryPending', () => {
  assert.match(farm, /tqEntryPending:Date\.now\(\)<Number\(W\.__KVPV_TQ_ENTRY_PENDING_UNTIL\|\|0\),tqEntryPendingMs:/);
});

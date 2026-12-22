/* Lane 8 round 95: summary.tqEntryPendingMs remaining.
 *   node --test tests/logic/farm-lane8-round95.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has tqEntryPendingMs', () => {
  assert.match(farm, /tqEntryPendingMs:Math\.max\(0,Number\(W\.__KVPV_TQ_ENTRY_PENDING_UNTIL\|\|0\)-Date\.now\(\)\),tqHold:/);
});

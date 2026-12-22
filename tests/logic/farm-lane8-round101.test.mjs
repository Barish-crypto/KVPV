/* Lane 8 round 101: summary.tqHoldMs remaining.
 *   node --test tests/logic/farm-lane8-round101.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has tqHoldMs', () => {
  assert.match(farm, /tqHoldMs:Math\.max\(0,Number\(W\.__KVPV_TQ_HOLD_UNTIL\|\|0\)-Date\.now\(\)\),farRingInside:/);
});

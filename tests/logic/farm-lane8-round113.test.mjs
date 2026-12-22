/* Lane 8 round 113: summary.farmYieldReason.
 *   node --test tests/logic/farm-lane8-round113.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has farmYieldReason', () => {
  assert.match(farm, /farmYieldReason:S\.farm\.signal\|\|\(plannerNextActionText\(\)==='tq_busy'\?'tq_busy':null\),farmYielding:/);
});

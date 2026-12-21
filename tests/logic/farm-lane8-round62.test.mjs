/* Lane 8 round 62 (2026-12-21): over-budget count decays when
 * the diagnosis fits the budget again.
 *   node --test tests/logic/farm-lane8-round62.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('diagnosisOverBudget decays within budget', () => {
  assert.match(farm, /else if\(F\.diagnosisOverBudget>0\)F\.diagnosisOverBudget--;/);
});

/* Lane 8 round 61 (2026-12-21): count diagnosis budget
 * overruns at rest decisions; summary exposes the count.
 *   node --test tests/logic/farm-lane8-round61.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest decision counts budget overruns', () => {
  assert.match(farm, /F\.diagnosisOverBudget=\(F\.diagnosisOverBudget\|\|0\)\+1;/);
  assert.match(farm, /diagnosisOverBudget:S\.farm\.diagnosisOverBudget\|\|0,diagnosisOverBudgetHigh:/);
});

/* Lane 8 round 60 (2026-12-21): summary flags whether the
 * preferred diagnosis stays within the 240-char budget.
 *   node --test tests/logic/farm-lane8-round60.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('diagnosisWithinBudget in summary', () => {
  assert.match(farm, /diagnosisWithinBudget:diagnosisPreferredText\(\)\.length<=240,diagnosisOverBudget:/);
});

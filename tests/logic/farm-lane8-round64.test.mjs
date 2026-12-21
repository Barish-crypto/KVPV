/* Lane 8 round 64 (2026-12-21): summary flags repeated
 * diagnosis budget overruns.
 *   node --test tests/logic/farm-lane8-round64.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('diagnosisOverBudgetHigh in summary', () => {
  assert.match(farm, /diagnosisOverBudgetHigh:\(S\.farm\.diagnosisOverBudget\|\|0\)>=3,/);
});

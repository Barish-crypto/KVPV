/* Lane 8 round 128: lane8AlertLabel into lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round128.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('lane8 aggregate has lane8AlertLabel', () => {
  assert.match(farm, /lane8:\{lane8HealthLabel:.*lane8NextActionLabel:.*lane8NextAction:.*lane8DiagnosisHigh:.*lane8DiagnosisUsedPct:.*lane8DiagnosisRemaining:40-.*lane8DiagnosisBudget:40,lane8DiagnosisWithinBudget:.*lane8DiagnosisChars:.*lane8Diagnosis:.*lane8AlertLabel:.*lane8Alert:/);
});

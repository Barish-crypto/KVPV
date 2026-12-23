/* Lane 8 round 65 (2026-12-21): lane8 aggregate carries the
 * over-budget flag next to the farm diagnosis.
 *   node --test tests/logic/farm-lane8-round65.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('lane8 aggregate has diagnosisOverBudgetHigh', () => {
  assert.match(farm, /lane8:\{lane8HealthCritical:lane8Health\(\)<50,lane8HealthLow:lane8Health\(\)<70,lane8HealthOk:lane8Health\(\)>=70,lane8HealthPct:lane8Health\(\),lane8HealthMax:100,lane8HealthScore:lane8Health\(\),lane8HealthLabel:.*lane8NextActionLabel:.*lane8NextAction:.*lane8DiagnosisHigh:.*lane8DiagnosisUsedPct:.*lane8DiagnosisRemaining:40-.*lane8DiagnosisBudget:40,lane8DiagnosisWithinBudget:.*lane8DiagnosisChars:.*lane8Diagnosis:.*lane8AlertLabel:.*lane8Alert:.*lane8Ok:.*lane8State:.*farmStateLabel:.*farmState:.*farmYielding:.*farmYieldReason:.*tqDiagnosis:.*plannerTqBusy:.*tqBusy:.*farRingInside:.*tqHoldMs:.*tqHold:.*tqEntryPendingMs:.*tqEntryPending:.*longFight:.*spotContested:.*selfDead:.*bossDuringRest:.*stallImminent:.*progressAgeMs:.*stallRisk:.*diagnosisOverBudgetHigh:\(S\.farm\.diagnosisOverBudget\|\|0\)>=3,farm:diagnosisPreferredText\(\),/);
});

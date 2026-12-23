/* Lane 8 round 76 (2026-12-22) scenario: stallRisk also in the
 * lane8 aggregate so integration sees shield-phase risk without
 * digging into summary.
 *   node --test tests/logic/farm-lane8-round76.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('lane8 aggregate has stallRisk', () => {
  assert.match(farm, /lane8:\{lane8HealthCritical:lane8Health\(\)<50,lane8HealthLow:lane8Health\(\)<70,lane8HealthOk:lane8Health\(\)>=70,lane8HealthPct:lane8Health\(\),lane8HealthMax:100,lane8HealthScore:lane8Health\(\),lane8HealthLabel:.*lane8NextActionLabel:.*lane8NextAction:.*lane8DiagnosisHigh:.*lane8DiagnosisUsedPct:.*lane8DiagnosisRemaining:40-.*lane8DiagnosisBudget:40,lane8DiagnosisWithinBudget:.*lane8DiagnosisChars:.*lane8Diagnosis:.*lane8AlertLabel:.*lane8Alert:.*lane8Ok:.*lane8State:.*farmStateLabel:.*farmState:.*farmYielding:.*farmYieldReason:.*tqDiagnosis:.*plannerTqBusy:.*tqBusy:.*farRingInside:.*tqHoldMs:.*tqHold:.*tqEntryPendingMs:.*tqEntryPending:.*longFight:.*spotContested:.*selfDead:.*bossDuringRest:.*stallImminent:.*progressAgeMs:.*stallRisk:!!\(S\.farm\.hasTarget&&S\.farm\.progressAt&&Date\.now\(\)-S\.farm\.progressAt>25000\),plannerNextAction:/);
});

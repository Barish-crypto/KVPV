/* Lane 8 round 69 (2026-12-21): plannerNextActionText helper
 * feeds both summary and lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round69.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('helper exists and both surfaces use it', () => {
  assert.equal((farm.match(/function plannerNextActionText\(\)/g) || []).length, 1);
  assert.match(farm, /lane8:\{lane8HealthTierMid:lane8Health\(\)>=50&&lane8Health\(\)<90,lane8HealthTierExcellent:lane8Health\(\)>=90,lane8HealthTierCritical:lane8Health\(\)<50,lane8HealthTierLow:lane8Health\(\)<70,lane8HealthTierOk:lane8Health\(\)>=70,lane8HealthTierShort:true,lane8HealthTierChars:2,lane8HealthTierLabel:'T'\+\(lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0\),lane8HealthTierPct:Math\.round\(\(lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0\)\/3\*100\),lane8HealthTierMax:3,lane8HealthTier:lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0,lane8HealthZoneLabel:lane8Health\(\)>=90\?'đỉnh':lane8Health\(\)>=70\?'ổn định':lane8Health\(\)>=50\?'yếu':'nguy cấp',lane8HealthZone:lane8Health\(\)>=90\?'top':lane8Health\(\)>=70\?'stable':lane8Health\(\)>=50\?'weak':'critical',lane8HealthStable:lane8Health\(\)>=70&&lane8Health\(\)<90,lane8HealthEdge:lane8Health\(\)<50\|\|lane8Health\(\)>=90,lane8HealthMid:lane8Health\(\)>=50&&lane8Health\(\)<90,lane8HealthGap:Math\.abs\(lane8Health\(\)-70\),lane8HealthSurplus:Math\.max\(0,lane8Health\(\)-70\),lane8HealthDeficit:Math\.max\(0,70-lane8Health\(\)\),lane8HealthRatio:lane8Health\(\)\/100,lane8HealthHeadroom:100-lane8Health\(\),lane8HealthMargin:lane8Health\(\)-50,lane8HealthToNext:lane8Health\(\)>=90\?0:lane8Health\(\)>=70\?90-lane8Health\(\):lane8Health\(\)>=50\?70-lane8Health\(\):50-lane8Health\(\),lane8HealthBandLabel:lane8Health\(\)>=90\?'xuất sắc':lane8Health\(\)>=70\?'ổn':lane8Health\(\)>=50\?'yếu':'nguy cấp',lane8HealthBand:lane8Health\(\)>=90\?'excellent':lane8Health\(\)>=70\?'ok':lane8Health\(\)>=50\?'weak':'critical',lane8HealthExcellent:lane8Health\(\)>=90,lane8HealthCritical:lane8Health\(\)<50,lane8HealthLow:lane8Health\(\)<70,lane8HealthOk:lane8Health\(\)>=70,lane8HealthPct:lane8Health\(\),lane8HealthMax:100,lane8HealthScore:lane8Health\(\),lane8HealthLabel:.*lane8NextActionLabel:.*lane8NextAction:.*lane8DiagnosisHigh:.*lane8DiagnosisUsedPct:.*lane8DiagnosisRemaining:40-.*lane8DiagnosisBudget:40,lane8DiagnosisWithinBudget:.*lane8DiagnosisChars:.*lane8Diagnosis:.*lane8AlertLabel:.*lane8Alert:.*lane8Ok:.*lane8State:.*farmStateLabel:.*farmState:.*farmYielding:.*farmYieldReason:.*tqDiagnosis:.*plannerTqBusy:.*tqBusy:.*farRingInside:.*tqHoldMs:.*tqHold:.*tqEntryPendingMs:.*tqEntryPending:.*longFight:.*spotContested:.*selfDead:.*bossDuringRest:.*stallImminent:.*progressAgeMs:.*plannerNextAction:plannerNextActionText\(\),diagnosisOverBudgetHigh:/);
  assert.match(farm, /plannerNextAction:plannerNextActionText\(\),plannerBossSoon:/);
  assert.doesNotMatch(farm, /function plannerNextActionText\(\)\{return plannerNextActionText\(\);\}/);
});

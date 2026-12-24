/* Lane 8 round 173: lane8HealthMargin into lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round173.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('lane8 aggregate has lane8HealthMargin', () => {
  assert.match(farm, /lane8:\{lane8HealthGradeCritical:lane8Health\(\)<50,lane8HealthGradeLow:lane8Health\(\)<70,lane8HealthGradeOk:lane8Health\(\)>=70,lane8HealthGradeShort:true,lane8HealthGradeChars:6,lane8HealthGradeLabel:'hạng '\+\(lane8Health\(\)>=90\?'S':lane8Health\(\)>=70\?'A':lane8Health\(\)>=50\?'B':'C'\),lane8HealthGrade:lane8Health\(\)>=90\?'S':lane8Health\(\)>=70\?'A':lane8Health\(\)>=50\?'B':'C',lane8HealthTierZoneLabel:lane8Health\(\)>=90\?'đỉnh':lane8Health\(\)>=70\?'ổn định':lane8Health\(\)>=50\?'yếu':'nguy cấp',lane8HealthTierZone:lane8Health\(\)>=90\?'top':lane8Health\(\)>=70\?'stable':lane8Health\(\)>=50\?'weak':'critical',lane8HealthTierStable:lane8Health\(\)>=70&&lane8Health\(\)<90,lane8HealthTierEdge:lane8Health\(\)<50\|\|lane8Health\(\)>=90,lane8HealthTierMid:lane8Health\(\)>=50&&lane8Health\(\)<90,lane8HealthTierExcellent:lane8Health\(\)>=90,lane8HealthTierCritical:lane8Health\(\)<50,lane8HealthTierLow:lane8Health\(\)<70,lane8HealthTierOk:lane8Health\(\)>=70,lane8HealthTierShort:true,lane8HealthTierChars:2,lane8HealthTierLabel:'T'\+\(lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0\),lane8HealthTierPct:Math\.round\(\(lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0\)\/3\*100\),lane8HealthTierMax:3,lane8HealthTier:lane8Health\(\)>=90\?3:lane8Health\(\)>=70\?2:lane8Health\(\)>=50\?1:0,lane8HealthZoneLabel:lane8Health\(\)>=90\?'đỉnh':lane8Health\(\)>=70\?'ổn định':lane8Health\(\)>=50\?'yếu':'nguy cấp',lane8HealthZone:lane8Health\(\)>=90\?'top':lane8Health\(\)>=70\?'stable':lane8Health\(\)>=50\?'weak':'critical',lane8HealthStable:lane8Health\(\)>=70&&lane8Health\(\)<90,lane8HealthEdge:lane8Health\(\)<50\|\|lane8Health\(\)>=90,lane8HealthMid:lane8Health\(\)>=50&&lane8Health\(\)<90,lane8HealthGap:Math\.abs\(lane8Health\(\)-70\),lane8HealthSurplus:Math\.max\(0,lane8Health\(\)-70\),lane8HealthDeficit:Math\.max\(0,70-lane8Health\(\)\),lane8HealthRatio:lane8Health\(\)\/100,lane8HealthHeadroom:100-lane8Health\(\),lane8HealthMargin:lane8Health\(\)-50,lane8HealthToNext:/);
});

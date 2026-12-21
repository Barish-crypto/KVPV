/* Lane 8 round 26 (2026-12-20): up-streak restores slice cap; health
 * average; rising streak in train diagnosis.
 *   node --test tests/logic/farm-lane8-round26.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('three rising health readings restore the slice cap', () => {
  assert.match(farm, /const maxSlices=\(\(\(F\.watchdogRests\|\|0\)>=3\|\|\(F\.downStreak\|\|0\)>=3\|\|\(F\.gradeTransitions\|\|0\)>=5\|\|\(\(F\.rests\|\|0\)>=4&&\(\(F\.watchdogRests\|\|0\)\+\(F\.ratioRests\|\|0\)\)\/F\.rests>0\.5\)\|\|\(F\.verdictChanges\|\|0\)>=5\)&&\(F\.upStreak\|\|0\)<3&&\(F\.stableRuns\|\|0\)<3\)\?1:FARM_MAX_SLICES;/);
});

test('health average is tracked', () => {
  assert.match(farm, /healthAvg:S\.farm\.healthSamples\?Math\.round\(S\.farm\.healthSum\/S\.farm\.healthSamples\):null,/);
});

test('train diagnosis names a rising health streak', () => {
  assert.match(farm, /sức khoẻ đang tăng '\+F\.upStreak\+' lần liên tiếp/);
});

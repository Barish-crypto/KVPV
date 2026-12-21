/* Lane 8 round 24 (2026-12-20): down-streak shrinks slice cap; health
 * min/max; recoveries named in rest diagnosis.
 *   node --test tests/logic/farm-lane8-round24.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('down streak of 3 shrinks the train slice cap', () => {
  assert.match(farm, /const maxSlices=\(\(\(F\.watchdogRests\|\|0\)>=3\|\|\(F\.downStreak\|\|0\)>=3\|\|\(F\.gradeTransitions\|\|0\)>=5\|\|\(\(F\.rests\|\|0\)>=4&&\(\(F\.watchdogRests\|\|0\)\+\(F\.ratioRests\|\|0\)\)\/F\.rests>0\.5\)\|\|\(F\.verdictChanges\|\|0\)>=5\)&&\(F\.upStreak\|\|0\)<3&&\(F\.stableRuns\|\|0\)<3\)\?1:FARM_MAX_SLICES;/);
});

test('health min and max are tracked', () => {
  assert.match(farm, /F\.healthMin=F\.healthMin===undefined\?healthNow:Math\.min\(F\.healthMin,healthNow\);/);
  assert.match(farm, /healthMin:S\.farm\.healthMin\?\?null,healthMax:S\.farm\.healthMax\?\?null,/);
});

test('rest diagnosis names recoveries', () => {
  assert.match(farm, /đã hồi phục '\+F\.healthRecoveries\+' lần/);
});

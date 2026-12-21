/* Lane 8 round 33 (2026-12-20): volatility shrinks slice cap,
 * transitions decay when stable, excellent named in train diagnosis.
 *   node --test tests/logic/farm-lane8-round33.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('volatile health shrinks the train slice cap', () => {
  assert.match(farm, /\(F\.gradeTransitions\|\|0\)>=5\|\|\(\(F\.rests\|\|0\)>=4&&\(\(F\.watchdogRests\|\|0\)\+\(F\.ratioRests\|\|0\)\)\/F\.rests>0\.5\)\|\|\(F\.verdictChanges\|\|0\)>=5\)&&\(F\.upStreak\|\|0\)<3&&\(F\.stableRuns\|\|0\)<3\)\?1:FARM_MAX_SLICES;/);
});

test('stable grade decays the transition count', () => {
  assert.match(farm, /if\(F\.gradePrev===gradeNow&&F\.gradeTransitions>0\)F\.gradeTransitions--;/);
});

test('train diagnosis names excellent health', () => {
  assert.match(farm, /sức khoẻ xuất sắc/);
});

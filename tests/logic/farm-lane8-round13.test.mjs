/* Lane 8 round 13 (2026-12-20): unified next-boss schedule; repeated
 * watchdog rests shrink the train slice cap; phu-van diagnosis.
 *   node --test tests/logic/farm-lane8-round13.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const farm = read('esm/modules/12-basic-outside.mjs');
const phuvan = read('esm/modules/16-phu-van-th.mjs');

test('nextBoss unifies beast and team ETAs, nearest first', () => {
  assert.match(farm, /nextBoss:\(\(\)=>\{const c=\[\['beast',S\.farm\.beastEtaMs\|\|0\],\['team',S\.farm\.teamEtaMs\|\|0\]\]\.filter\(x=>x\[1\]>0\)\.sort\(\(a,b\)=>a\[1\]-b\[1\]\);/);
});

test('three watchdog rests shrink train cap from 2 slices to 1', () => {
  assert.match(farm, /const maxSlices=\(\(\(F\.watchdogRests\|\|0\)>=3\|\|\(F\.downStreak\|\|0\)>=3\|\|\(F\.gradeTransitions\|\|0\)>=5\|\|\(\(F\.rests\|\|0\)>=4&&\(\(F\.watchdogRests\|\|0\)\+\(F\.ratioRests\|\|0\)\)\/F\.rests>0\.5\)\|\|\(F\.verdictChanges\|\|0\)>=5\)&&\(F\.upStreak\|\|0\)<3&&\(F\.stableRuns\|\|0\)<3\)\?1:FARM_MAX_SLICES;/);
  assert.match(farm, /if\(F\.slices>=maxSlices\)\{F\.rests\+\+;/);
});

test('phu-van publishes a one-sentence diagnosis', () => {
  assert.match(phuvan, /W\.KVPV_PHUVAN_DIAGNOSIS=scope\?\.inside===true/);
});

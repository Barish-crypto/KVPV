/* Lane 8 round 35 (2026-12-20): stable runs restore slice cap,
 * volatility episodes, stability in rest diagnosis.
 *   node --test tests/logic/farm-lane8-round35.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('three stable runs restore the slice cap', () => {
  assert.match(farm, /&&\(F\.stableRuns\|\|0\)<3\)\?1:FARM_MAX_SLICES;/);
});

test('volatility episodes are counted once per episode', () => {
  assert.match(farm, /if\(\(F\.gradeTransitions\|\|0\)>=5&&!F\.volatileActive\)\{F\.volatileActive=true;F\.volatileEpisodes=/);
  assert.match(farm, /volatileEpisodes:S\.farm\.volatileEpisodes\|\|0,/);
});

test('rest diagnosis names stability', () => {
  assert.match(farm, /sức khoẻ ổn định '\+F\.stableRuns\+' lần liên tiếp/);
});

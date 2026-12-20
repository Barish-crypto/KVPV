/* Lane 8 round 34 (2026-12-20): stable grade runs; excellent and
 * volatility named in diagnoses.
 *   node --test tests/logic/farm-lane8-round34.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('stable grade runs are counted and exposed', () => {
  assert.match(farm, /F\.stableRuns=F\.gradePrev===gradeNow\?\(F\.stableRuns\|\|0\)\+1:0;/);
  assert.match(farm, /stableRuns:S\.farm\.stableRuns\|\|0,/);
});

test('rest diagnosis names excellent entries', () => {
  assert.match(farm, /đã lên xuất sắc '\+F\.excellentEntries\+' lần/);
});

test('train diagnosis names volatility', () => {
  assert.match(farm, /sức khoẻ đang dao động/);
});

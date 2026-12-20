/* Lane 8 round 28 (2026-12-20): sliding health-average window,
 * avg-low rests counted, average in train diagnosis.
 *   node --test tests/logic/farm-lane8-round28.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('health average window halves past 20 samples', () => {
  assert.match(farm, /if\(F\.healthSamples>20\)\{F\.healthSum=Math\.round\(F\.healthSum\/2\);F\.healthSamples=Math\.ceil\(F\.healthSamples\/2\);\}/);
});

test('avg-low rests are counted and exposed', () => {
  assert.match(farm, /avgLowRests:S\.farm\.avgLowRests\|\|0,/);
});

test('train diagnosis names average health', () => {
  assert.match(farm, /sức khoẻ trung bình '\+Math\.round\(F\.healthSum\/F\.healthSamples\)/);
});

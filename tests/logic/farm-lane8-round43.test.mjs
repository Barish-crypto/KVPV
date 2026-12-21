/* Lane 8 round 43 (2026-12-21): long-rest-high shrinks the slice
 * cap; gradeLabel in the lane8 summary.
 *   node --test tests/logic/farm-lane8-round43.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('long-rest-high shrinks the slice cap in logic and status', () => {
  assert.match(farm, /const maxSlices=\(\(\(F\.watchdogRests\|\|0\)>=3\|\|\(F\.downStreak\|\|0\)>=3\|\|\(F\.gradeTransitions\|\|0\)>=5\|\|\(\(F\.rests\|\|0\)>=4/);
  assert.match(farm, /maxSlices:\(\(\(S\.farm\.watchdogRests\|\|0\)>=3/);
});

test('summary carries the Vietnamese grade label', () => {
  assert.match(farm, /gradeLabel:gradeLabel\(lane8Health\(\)\),/);
});

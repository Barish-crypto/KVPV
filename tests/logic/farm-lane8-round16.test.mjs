/* Lane 8 round 16 (2026-12-20): top yield source; team diagnosis cached;
 * boss-aligned rests counted.
 *   node --test tests/logic/farm-lane8-round16.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('top yield source is named with its count', () => {
  assert.match(farm, /topYieldSource:\(\(\)=>\{const e=Object\.entries\(S\.farm\.yieldCounts\|\|\{\}\)\.sort\(\(a,b\)=>b\[1\]-a\[1\]\);/);
});

test('team diagnosis is cached like tower and beast', () => {
  assert.match(farm, /S\.farm\.teamDiagnosis=t\?\.diagnosis\|\|null;/);
  assert.match(farm, /team:S\.farm\.teamDiagnosis\|\|null,/);
});

test('boss-aligned rests are counted', () => {
  assert.match(farm, /if\(Number\.isFinite\(bossEta\)&&bossEta<restMs\)F\.bossAlignedRests=\(F\.bossAlignedRests\|\|0\)\+1;/);
});

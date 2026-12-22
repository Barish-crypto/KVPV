/* Lane 8 round 81 (2026-12-22) scenario: stall heal about to fire.
 * summary.stallImminent at >28s no real progress, before the 30s
 * farm-stall heal, so console can tell shield phase from a hang.
 *   node --test tests/logic/farm-lane8-round81.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary has stallImminent', () => {
  assert.match(farm, /stallImminent:!!\(S\.farm\.hasTarget&&S\.farm\.progressAt&&Date\.now\(\)-S\.farm\.progressAt>28000\),progressAgeMs:/);
});

/* Lane 8 round 74 (2026-12-22) scenario: merge main planner-live
 * (plannerDecision in farm status) without losing lane8 rounds
 * 70-73: plannerBossSoon and yield-first over boss_soon.
 *   node --test tests/logic/farm-lane8-round74.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('planner live decision and lane8 signals coexist', () => {
  assert.match(farm, /planner:\{mode:'live',decision:S\.farm\.plannerDecision,/);
  assert.match(farm, /plannerBossSoon:plannerNextActionText\(\)==='boss_soon',/);
  assert.match(farm, /F\.signal==='red_dot'\)return 'yield';/);
});

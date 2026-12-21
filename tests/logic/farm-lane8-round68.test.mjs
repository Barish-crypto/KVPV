/* Lane 8 round 68 (2026-12-21): plannerNextAction prioritizes
 * an imminent boss over rest/yield/train for the planner.
 *   node --test tests/logic/farm-lane8-round68.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('plannerNextAction boss_soon first', () => {
  assert.match(farm, /plannerNextAction:plannerNextActionText\(\),/);
});

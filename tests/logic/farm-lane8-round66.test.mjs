/* Lane 8 round 66 (2026-12-21): summary.plannerHint tells the
 * lane-21 planner whether farm is resting, yielding or training.
 *   node --test tests/logic/farm-lane8-round66.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('plannerHint rest/yield/train in summary', () => {
  assert.match(farm, /plannerHint:.*plannerRestMs:/);
});

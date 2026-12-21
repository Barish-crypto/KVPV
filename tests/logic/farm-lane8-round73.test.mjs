/* Lane 8 round 73 (2026-12-22) scenario: red-dot signal (rank
 * 35) while boss ETA <=60s. Red-dot outranks farm/train (40),
 * so plannerNextAction yields instead of boss_soon.
 *   node --test tests/logic/farm-lane8-round73.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('red_dot yield outranks boss_soon', () => {
  assert.match(farm, /F\.signal==='scene_lease'\|\|F\.signal==='red_dot'\)return 'yield';/);
});

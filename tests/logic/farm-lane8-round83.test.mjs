/* Lane 8 round 83 (2026-12-22) scenario: boss respawns during a
 * long farm rest. summary.bossDuringRest flags it so planner can
 * wake farm for the boss window instead of sleeping through it.
 *   node --test tests/logic/farm-lane8-round83.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary has bossDuringRest', () => {
  assert.match(farm, /bossDuringRest:!!\(S\.farm\.restUntil&&Date\.now\(\)<S\.farm\.restUntil&&plannerNextActionText\(\)==='boss_soon'\)/);
});

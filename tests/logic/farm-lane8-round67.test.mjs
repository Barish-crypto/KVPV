/* Lane 8 round 67 (2026-12-21): planner hint carries rest
 * remaining and next boss ETA for the lane-21 planner.
 *   node --test tests/logic/farm-lane8-round67.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('plannerRestMs and plannerBossEtaMs in summary', () => {
  assert.match(farm, /plannerRestMs:S\.farm\.restUntil\?Math\.max\(0,S\.farm\.restUntil-Date\.now\(\)\):0,/);
  assert.match(farm, /plannerBossEtaMs:Math\.min\(S\.farm\.beastEtaMs\|\|Infinity,S\.farm\.teamEtaMs\|\|Infinity\)/);
});

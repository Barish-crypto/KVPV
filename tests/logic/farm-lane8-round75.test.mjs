/* Lane 8 round 75 (2026-12-22) scenario: shield-phase boss HP
 * still >25s with a live target. summary.stallRisk flags the
 * approaching 30s farm-stall heal so live console can tell a
 * shield phase from a real freeze.
 *   node --test tests/logic/farm-lane8-round75.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('stallRisk flags target with no progress over 25s', () => {
  assert.match(farm, /stallRisk:!!\(S\.farm\.hasTarget&&S\.farm\.progressAt&&Date\.now\(\)-S\.farm\.progressAt>25000\),/);
});

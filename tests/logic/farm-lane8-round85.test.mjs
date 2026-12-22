/* Lane 8 round 85 (2026-12-22) scenario: death mid world-map farm.
 * summary.selfDead exposes native isDead so planner/console see
 * waiting-revive instead of a silent stall.
 *   node --test tests/logic/farm-lane8-round85.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary has selfDead', () => {
  assert.match(farm, /selfDead:S\.reason==='dead'/);
});

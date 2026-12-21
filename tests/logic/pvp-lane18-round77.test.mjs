/* Lane 18 PvP round 77: 87 status exposes last-rank reward state.
 *   node --test tests/logic/pvp-lane18-round77.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('status last rank fields', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /lastRankAt:S\.lastRankAt/);
  assert.match(s, /lastRankHasAwd:/);
  assert.match(s, /lastRankHasGet:/);
});

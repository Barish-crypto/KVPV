/* Lane 18 PvP round 78: build verified — V1 24a74a1d7f7a,
 * 124 modules, syntax OK, last-rank RPC present in FULL bundle
 * (2 hits). Bundle artifacts reverted; integration rebuilds.
 *   node --test tests/logic/pvp-lane18-round78.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('source carries last rank claim for build', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /GetCrossPvpLastRankReward\(/);
  assert.match(s, /GetCrossPvpLastRank\(\)/);
});

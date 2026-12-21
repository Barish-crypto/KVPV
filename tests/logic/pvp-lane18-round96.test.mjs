/* Lane 18 PvP round 96: native-hooks manifest still matches after
 * round-72 RPC addition (called via api object, no new _Ba ref).
 *   node --test tests/logic/pvp-lane18-round96.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('last rank via api object', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /r\.GetCrossPvpLastRankReward\(/);
  assert.doesNotMatch(s, /_Ba\?\._gg\?\._Rhn\?\.ins\?\.GetCrossPvp/);
});

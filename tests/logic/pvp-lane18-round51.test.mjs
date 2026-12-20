/* Lane 18 PvP round 51: Arena records/rank are display only
 * (getArenaChallengeRecord/getArenaRank + cfg lookups); no win-
 * streak claim RPC exists. Rank reward stays mail (lane 4).
 *   node --test tests/logic/pvp-lane18-round51.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no invented Arena streak claim', () => {
  for (const f of ['04-engine.mjs', '38-reborn-executors.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(s, /getArenaChallengeRecord\(|getArenaRank\(/,
      f + ' display RPCs not called as claims');
  }
});

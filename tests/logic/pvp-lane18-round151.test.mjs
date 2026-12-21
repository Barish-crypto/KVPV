/* Lane 18 PvP round 151: 87 persists lastRankQuery/lastQuery
 * (session + handoff) so reload respects query cadence.
 *   node --test tests/logic/pvp-lane18-round151.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('query cadence persisted', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /lastRankQuery:S\.lastRankQuery,lastQuery:S\.lastQuery/);
  assert.match(s, /S\.lastRankQuery=carry\.lastRankQuery\|\|0/);
  assert.match(s, /S\.lastRankQuery=t;persist\(\);r\.GetCrossPvpLastRank\(\)/);
  assert.match(s, /S\.lastQuery=t;persist\(\);r\.GetCrossServerCopyAchievementInfo\(\)/);
});

/* Lane 18 PvP round 117: rank-reward family fully mapped —
 * PvP claims only marry season + cross last-rank; rest lane 4/7.
 *   node --test tests/logic/pvp-lane18-round117.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('rank family mapped', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /GetMarryArenaSeasonRankAward/);
  assert.match(all, /GetCrossPvpLastRankReward/);
  assert.doesNotMatch(all,
    /FetchRankReward|GetSiegeRankAwards|getCpFightRankReward|getCrossRankWelfareReward|GetFighFourRankReward|GetWorldOverlordRankReward/);
});

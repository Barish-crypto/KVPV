/* Lane 18 PvP round 74: *Rank*Reward client sweep — FetchRankReward
 * (lane 4) and WorldOverlord (lane 7) already claimed; Siege /
 * CpFight (rp822) / FightFour / CrossRankWelfare are other-event
 * rewards gated by their own red dots — PvP scope must not claim
 * them blindly. Recorded as lane 4/7 candidates in skill.
 *   node --test tests/logic/pvp-lane18-round74.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('rank rewards mapped, no blind claim in PvP scope', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /GetSiegeRankAwards|getCpFightRankReward|GetFighFourRankReward|getCrossRankWelfareReward/,
      f);
  }
});

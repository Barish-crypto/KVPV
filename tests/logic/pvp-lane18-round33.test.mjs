/* Lane 18 PvP round 33: client mine marry arena — _qGt RPCs are
 * Info/RankInfo/CurRankList/LastRankList (display), ChallengeList,
 * Flush (free), DailyAward/SegAward/SeasonRankAward (all claimed by
 * 65), BuyMarryArenaTimes + BuyFlushTimes (spend, never call).
 * No weekly-rank claim exists beyond season award.
 *   node --test tests/logic/pvp-lane18-round33.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('65 claims all marry awards, never buys', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  for (const rpc of ['GetMarryArenaDailyAward', 'GetMarryArenaSegAward',
    'GetMarryArenaSeasonRankAward']) {
    assert.match(s, new RegExp(rpc), rpc + ' claimed');
  }
  assert.doesNotMatch(s, /BuyMarryArenaTimes|BuyFlushTimes/,
    'never buys attempts or flushes');
});

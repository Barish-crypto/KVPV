/* Lane 18 PvP round 75: *Award client sweep — only marry-arena
 * awards are PvP (already claimed by 65); pay/invest awards are
 * spend systems, dragon-boat/siege belong to other lanes.
 *   node --test tests/logic/pvp-lane18-round75.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('award sweep mapped', () => {
  const m65 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  for (const rpc of ['GetMarryArenaDailyAward',
    'GetMarryArenaSegAward', 'GetMarryArenaSeasonRankAward']) {
    assert.match(m65, new RegExp(rpc), rpc);
  }
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /GetCumulPayAward|GetInvestAward|GetFirstPayAward|GetDayPayAward/,
      f + ' no pay awards');
  }
});

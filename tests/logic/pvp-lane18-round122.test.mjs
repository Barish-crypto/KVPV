/* Lane 18 PvP round 122: marry seg award already per-seg loop,
 * season no-arg; no tier-choice like last-rank.
 *   node --test tests/logic/pvp-lane18-round122.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('marry tiers mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /GetMarryArenaSegAward\(seg\)/);
  assert.match(s, /GetMarryArenaSeasonRankAward\(\)/);
  assert.match(s, /GetMarryArenaDailyAward\(seg\)/);
});

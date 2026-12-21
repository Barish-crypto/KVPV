/* Lane 18 PvP round 84: *Season client sweep — only marry-arena
 * season rank award is PvP (claimed by 65); season tasks belong
 * to daily/task lanes.
 *   node --test tests/logic/pvp-lane18-round84.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('season sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /GetMarryArenaSeasonRankAward/);
  assert.doesNotMatch(s, /getSeasonTaskReward/);
});

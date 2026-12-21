/* Lane 18 PvP round 79: *Cross* client sweep — cross-server
 * claims are achievement + last-rank (87); welfare reward is a
 * lane 4/7 candidate; rest are display/config getters.
 *   node --test tests/logic/pvp-lane18-round79.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('cross sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /GetCrossServerCopyAchievementReward/);
  assert.match(s, /GetCrossPvpLastRankReward/);
  assert.doesNotMatch(s, /getCrossRankWelfareReward/);
});

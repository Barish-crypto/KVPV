/* Lane 18 PvP round 34: client mine cross-server — only safe claim
 * is CrossServerCopyAchievementReward (87 already claims); the rest
 * is StrongHold/Tower/ScoreRank UI and NPC behavior-tree actions
 * (CrossServerPvpAutoEventAction is NPC, not a player toggle).
 * 87 must never enter stronghold/tower PvP.
 *   node --test tests/logic/pvp-lane18-round34.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('87 claims achievement only, never stronghold/tower', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /GetCrossServerCopyAchievementReward/);
  assert.doesNotMatch(s, /StrongHold|BuildTower|RobHold|rqEtScene/,
    'no cross-server PvP entry');
});

/* Lane 18 PvP round 53: fireGodInfo shape — [0] present, [1]
 * player id, [2] team id compared against getMyFightTeamId so
 * honor never targets own team.
 *   node --test tests/logic/pvp-lane18-round53.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('15 reads fireGodInfo id/team correctly', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.match(s, /god\?\.\[0\]&&enemyTeam\(god\[2\]\)/);
  assert.match(s, /const id=god\[1\]/);
  assert.match(s, /getMyFightTeamId/);
});

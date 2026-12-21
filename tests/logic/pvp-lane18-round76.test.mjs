/* Lane 18 PvP round 76: 87 last-rank claim timestamp persists
 * (sessionStorage + _handoff) so F5/reload cannot re-claim
 * inside the 10-minute window.
 *   node --test tests/logic/pvp-lane18-round76.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('lastRankAt persisted and handed off', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /lastRankAt:S\.lastRankAt,/);
  assert.match(s, /S\.lastRankAt=carry\.lastRankAt\|\|0/);
  assert.match(s, /S\.lastRankAt=Number\(x\.lastRankAt\)\|\|0/);
  assert.match(s, /S\.lastRankAt=t;persist\(\);r\.GetCrossPvpLastRankReward\(/);
});

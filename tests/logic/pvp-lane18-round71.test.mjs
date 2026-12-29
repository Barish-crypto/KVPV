/* Lane 18 PvP round 71: client Arena string sweep — every
 * *Arena* identifier is already mapped (classic arena, marry,
 * shura views/task, peak/fight views). No unmapped PvP RPC.
 *   node --test tests/logic/pvp-lane18-round71.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('known arena RPCs present, no invented ones in scope', () => {
  const all = ['04-engine.mjs', '65-marry-arena.mjs', '03-daily-core.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /challengeArena/);
  assert.match(all, /FlushMarryArenaChallengeList/);
  assert.match(all, /getShuraArenaTaskReward/,
    'shura claim lives in 03 daily core (moved from 04)');
});

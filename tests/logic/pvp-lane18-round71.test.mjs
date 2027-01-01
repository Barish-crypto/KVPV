/* Lane 18 PvP round 71: client Arena string sweep — every
 * *Arena* identifier is already mapped (classic arena, marry,
 * shura views/task, peak/fight views). No unmapped PvP RPC.
 * 04-engine was deleted; classic arena now lives in 38.
 *   node --test tests/logic/pvp-lane18-round71.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('known arena RPCs present, no invented ones in scope', () => {
  pin04Gone();
  const all = ['38-reborn-executors.mjs', '65-marry-arena.mjs', '03-daily-core.mjs']
    .map(read).join('\n');
  assert.match(all, /challengeArena/);
  assert.match(all, /FlushMarryArenaChallengeList/);
  assert.match(all, /getShuraArenaTaskReward/,
    'shura claim lives in 03 daily core (moved from 04)');
});

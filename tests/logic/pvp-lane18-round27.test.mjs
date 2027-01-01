/* Lane 18 PvP round 27: Arena invariants. The 04-engine Arena quest
 * segment was deleted with 04; 38-reborn-executors is the remaining Arena
 * executor and must keep: no buy/reset RPC, free flush capped at 10,
 * power margin 1.08, fetch cooldown 30s, swallowed-ACK pending cleared
 * after 120s (never latches).
 *   node --test tests/logic/pvp-lane18-round27.test.mjs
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

test('38 arena keeps PvP invariants; 04 arena segment gone', () => {
  pin04Gone();
  const reborn = read('38-reborn-executors.mjs');
  assert.match(reborn, /allowKNB:false/);
  assert.doesNotMatch(reborn, /resetEnterCD|BuyArena|buyAttempts/);
  assert.match(reborn, /power>=r\.power\*1\.08/, '38 safety margin kept');
  assert.match(reborn, /arenaFlushes=\(S\.arenaFlushes\|\|0\)\+1\)<=10/,
    '38 free flush capped at 10');
  assert.match(reborn, /S\.nextFetch=Date\.now\(\)\+30000/,
    '38 arena fetch cooldown 30s');
  assert.match(reborn, /Date\.now\(\)-p\.at>120000/,
    '38 swallowed ACK pending clears after 120s, never latches');
  assert.match(reborn, /dailyRemaining=.*Math\.min\(attempts,10-used\)/,
    '38 daily free attempts capped at 10');
});

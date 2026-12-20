/* Lane 18 PvP round 27: coverage extension — Arena paths outside the
 * 8-module scope join the invariant ladder (8 -> 10 modules):
 * 38-reborn Arena executor and 04-engine Arena quest segment must
 * keep: no buy/reset RPC, free flush capped at 10, power margin 1.08,
 * swallowed-ACK retry bounded (04 sameStateRetryMs).
 *   node --test tests/logic/pvp-lane18-round27.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');

test('coverage 10/10: 38 + 04 arena keep PvP invariants', () => {
  const reborn = read('38-reborn-executors.mjs');
  assert.match(reborn, /allowKNB:false/);
  assert.doesNotMatch(reborn, /resetEnterCD|BuyArena|buyAttempts/);
  assert.match(reborn, /arenaFlushes=\(S\.arenaFlushes\|\|0\)\+1\)<=10/,
    '38 free flush capped at 10');
  const engine = read('04-engine.mjs');
  assert.match(engine, /minPowerAdvantage:1\.08/, '04 safety margin kept');
  assert.match(engine, /maxFlushesPerDay:10,flushCooldownMs:30000/);
  assert.match(engine, /sameStateRetryMs:600000/,
    '04 swallowed ACK retries after 10min, never latches');
  assert.doesNotMatch(engine, /resetEnterCD\(/, '04 never resets CD for money');
});

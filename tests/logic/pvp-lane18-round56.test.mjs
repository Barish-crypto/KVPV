/* Lane 18 PvP round 56: joinAwardStates rows [?,state]; state 1 =
 * claimable. 74 findIndex claims every ready index sequentially,
 * ACK when state flips from 1, 3 fails -> 5min backoff.
 *   node --test tests/logic/pvp-lane18-round56.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('74 claims all ready join awards', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /findIndex\(\(state\)=>Number\(state\?\.\[1\]\)===1\)/);
  assert.match(s, /getTtiJoinAward\(index\)/);
  assert.match(s, /claimBackoff=Date\.now\(\)\+300000/);
});

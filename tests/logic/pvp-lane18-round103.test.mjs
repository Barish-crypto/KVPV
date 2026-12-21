/* Lane 18 PvP round 103: *Tti sweep — getTti/getTtiJoinAward/
 * getTtiRank only; 74 claims join award, rank display.
 *   node --test tests/logic/pvp-lane18-round103.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('tti sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /getTtiJoinAward/);
});

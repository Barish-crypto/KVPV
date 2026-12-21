/* Lane 18 PvP round 89: *Camp client sweep — GetCampBattlePkReward
 * is battle-end summary claim (needs camp-battle context, lane
 * 4/7 candidate); self/score rewards already lane 4.
 *   node --test tests/logic/pvp-lane18-round89.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('camp sweep mapped, no blind pk claim', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /GetCampBattlePkReward/, f);
  }
});

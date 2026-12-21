/* Lane 18 PvP round 184: client Kill/Rob scan — secKill
 * shop UI, red-packet rob, robot; no PvP claim RPC in scope.
 *   node --test tests/logic/pvp-lane18-round184.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no kill rob rpc in scope', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /secKill|RobMarryRedPkt|getKillBuyAward/, f);
  }
});

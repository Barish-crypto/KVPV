/* Lane 18 PvP round 101: *Reward sweep — Arena rank reward is
 * mail getAward(mailId) gated checkIsGetArenaReward, claimed by
 * lane 4 mail path; no duplicate in PvP scope.
 *   node --test tests/logic/pvp-lane18-round101.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('reward sweep mapped', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /checkIsGetArenaReward|getAward\(/, f);
  }
});

/* Lane 18 PvP round 73: *Battle* client sweep — CampBattle
 * rewards already claimed by lane 4 red-dot (campBattleAward /
 * campScoreAward); PvP scope must not duplicate-claim them.
 *   node --test tests/logic/pvp-lane18-round73.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('camp battle rewards owned by red-dot, not duplicated', () => {
  const rd = fs.readFileSync(
    path.join(ROOT, 'esm/modules/01-red-dot-module.mjs'), 'utf8');
  assert.match(rd, /campBattleAward/);
  assert.match(rd, /campScoreAward/);
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /GetSelfCampBattle|GetCampBattlePk/, f);
  }
});

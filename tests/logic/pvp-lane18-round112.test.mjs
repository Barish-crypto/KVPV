/* Lane 18 PvP round 112: FightFour handled in 70-four-worship;
 * rank reward candidate stays lane 4/7, PvP no blind claim.
 *   node --test tests/logic/pvp-lane18-round112.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('fightfour mapped', () => {
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/70-four-worship.mjs'), 'utf8'),
    /FightFour|FighFour/);
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /FightFour|FighFour/, f);
  }
});

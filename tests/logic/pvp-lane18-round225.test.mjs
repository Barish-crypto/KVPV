/* Lane 18 PvP round 225: Cross/Global state, getIsCrossGlobal
 * used by 86 legitimately.
 *   node --test tests/logic/pvp-lane18-round225.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('cross global read only in scope', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(src, /getIsCrossGlobal/);
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /setGlobalCrossTeamType|getGlobalRankInfo/, f);
  }
});

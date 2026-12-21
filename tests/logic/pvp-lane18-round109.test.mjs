/* Lane 18 PvP round 109: *Strongest sweep — 16-strongest-team
 * owns it; PvP scope does not duplicate.
 *   node --test tests/logic/pvp-lane18-round109.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('strongest sweep mapped', () => {
  assert.ok(fs.existsSync(
    path.join(ROOT, 'esm/modules/16-strongest-team.mjs')));
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /Strongest/, f);
  }
});

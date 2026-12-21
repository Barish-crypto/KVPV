/* Lane 18 PvP round 138: Date.now via global Date (FakeDate
 * harness compatible); 87 single wrapper.
 *   node --test tests/logic/pvp-lane18-round138.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('date now harness compatible', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.equal([...s.matchAll(/Date\.now\(\)/g)].length, 1);
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /performance\.now|hrtime/, f);
  }
});

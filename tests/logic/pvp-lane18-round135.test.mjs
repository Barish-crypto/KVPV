/* Lane 18 PvP round 135: no TODO/FIXME/XXX/HACK in PvP scope.
 *   node --test tests/logic/pvp-lane18-round135.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no todo markers', () => {
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '71-kiem-khieu-basic.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /TODO|FIXME|XXX|HACK/, f);
  }
});

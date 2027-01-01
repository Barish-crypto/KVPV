/* Lane 18 PvP round 92: scope files. 04-engine was deleted from the
 * architecture; the remaining PvP scope files must exist and 04 must
 * stay absent (file + manifest).
 *   node --test tests/logic/pvp-lane18-round92.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('scope files exist; 04 stays removed', () => {
  pin04Gone();
  for (const f of ['15-honor-targets.mjs',
    '30-tienvi-goals.mjs', '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '71-kiem-khieu-basic.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs',
    '38-reborn-executors.mjs']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'esm/modules', f)), f);
  }
});

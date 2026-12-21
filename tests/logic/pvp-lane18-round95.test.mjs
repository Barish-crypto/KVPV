/* Lane 18 PvP round 95: manifest/index untouched from base —
 * no new module, no reorder; integration needs no catalog merge.
 *   node --test tests/logic/pvp-lane18-round95.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('manifest lists pvp modules', () => {
  const m = fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8');
  for (const f of ['65-marry-arena', '71-kiem-khieu',
    '74-tien-ton-native-auto', '86-tien-duyen-dai-chien',
    '87-crossserver-achievements']) {
    assert.match(m, new RegExp(f), f);
  }
});

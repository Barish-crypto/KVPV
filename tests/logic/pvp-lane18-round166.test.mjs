/* Lane 18 PvP round 166: build verified V1 8553847d1bf1,
 * 124 ESM modules, claimBackoff in FULL bundle; bundles reverted.
 *   node --test tests/logic/pvp-lane18-round166.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('build sources present', () => {
  for (const f of ['65-marry-arena.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'esm/modules', f)), f);
  }
});

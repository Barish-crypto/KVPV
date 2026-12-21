/* Lane 18 PvP round 92: integration diff from base 341c0a17 is
 * 9 source files, +133/-48 — small, merge-friendly. Files:
 * 04,15,30,65,71,71-basic,74,86,87 (all PvP scope).
 *   node --test tests/logic/pvp-lane18-round92.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('scope files exist', () => {
  for (const f of ['04-engine.mjs', '15-honor-targets.mjs',
    '30-tienvi-goals.mjs', '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '71-kiem-khieu-basic.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'esm/modules', f)), f);
  }
});

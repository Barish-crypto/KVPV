/* Lane 18 PvP round 132: retry constants bounded 10s..600s,
 * none zero/infinite.
 *   node --test tests/logic/pvp-lane18-round132.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('retry constants bounded', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  const vals = [...all.matchAll(/[A-Z_]+_MS=(\d+)/g)].map(m => Number(m[1]));
  assert.ok(vals.length >= 5);
  assert.ok(vals.every(v => v >= 1000 && v <= 3600000));
});

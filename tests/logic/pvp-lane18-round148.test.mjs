/* Lane 18 PvP round 148: poll floors 250ms window / 1s / 5s /
 * 30s idle — no busy loop.
 *   node --test tests/logic/pvp-lane18-round148.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('poll floors', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /pollMs:250/);
  assert.match(all, /idlePollMs:30000/);
  assert.doesNotMatch(all, /tick,(0|1|10|16)\)/);
});

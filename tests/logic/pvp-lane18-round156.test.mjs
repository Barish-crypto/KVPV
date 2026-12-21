/* Lane 18 PvP round 156: dead check isDead/waiting_revive,
 * no paid revive.
 *   node --test tests/logic/pvp-lane18-round156.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('dead check no paid revive', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /isDead/);
  assert.doesNotMatch(all, /revive.*KNB|buyRevive|reliveByGold/i);
});

/* Lane 18 PvP round 133: caps bounded (award fails 3, info retry
 * 12) with deferral, not permanent latch.
 *   node --test tests/logic/pvp-lane18-round133.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('caps bounded', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  assert.match(all, /AWARD_MAX_FAILS=3/);
  assert.match(all, /INFO_RETRY_MAX=12/);
});

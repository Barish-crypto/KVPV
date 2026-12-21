/* Lane 18 PvP round 134: 91 distinct reason strings, snake_case,
 * diagnosable status.
 *   node --test tests/logic/pvp-lane18-round134.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('reason strings diagnosable', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  const reasons = new Set([...all.matchAll(/reason='([a-z_]+)'/g)]
    .map(m => m[1]));
  assert.ok(reasons.size >= 80, String(reasons.size));
});

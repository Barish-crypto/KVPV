/* Lane 18 PvP round 46: localStorage in PvP scope — only 71 uses
 * it, key is actor-scoped (kvpv.kiem-khieu.v1.<actor>) and attempts
 * are pruned to the last 150 entries, so storage cannot grow
 * unbounded across days or leak between characters.
 *   node --test tests/logic/pvp-lane18-round46.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('71 storage actor-scoped and pruned', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /storage='kvpv\.kiem-khieu\.v1\.'\+actor/);
  assert.match(s, /slice\(-150\)/);
  // 65 (lane7) persists arena outcomes; integration actor-scoped its
  // key like 71 so it cannot leak between characters either.
  const arena = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(arena, /kvpv\.arena\.outcomes\.v1\.'\+actor/);
  assert.doesNotMatch(arena, /outcomes\.v1'\s*[,)]/);
  for (const f of ['15-honor-targets.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /localStorage/, f + ' no storage');
  }
});

/* Lane 18 PvP round 143: global exports unique per module
 * (KVPV_PLAYER_ASK_AT is a shared ask-throttle, excluded).
 *   node --test tests/logic/pvp-lane18-round143.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('global exports unique', () => {
  const names = [];
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '71-kiem-khieu-basic.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    names.push(...[...s.matchAll(/(KVPV_[A-Z_]+)=/g)].map(m => m[1])
      .filter(n => n !== 'KVPV_PLAYER_ASK_AT'));
  }
  assert.equal(new Set(names).size, names.length, names.join(','));
});

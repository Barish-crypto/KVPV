/* Lane 18 PvP round 137: optional chaining is native-guard pattern
 * with waiting_* reasons surfacing, counts bounded per module.
 *   node --test tests/logic/pvp-lane18-round137.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('optional chaining bounded', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    const n = [...s.matchAll(/\?\./g)].length;
    assert.ok(n < 300, `${f} ${n}`); // 11:12 2026-12-24: 65-marry-arena 288 after lane7 statusLite sweep
    assert.match(s, /waiting_/, f);
  }
});

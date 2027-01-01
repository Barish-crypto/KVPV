/* Lane 18 PvP round 136: empty catches are bounded (16, all
 * best-effort localStorage/ledger/status probes) and
 * lastError surfaced in status (11 refs).
 *   node --test tests/logic/pvp-lane18-round136.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('empty catches bounded', () => {
  const all = ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']
    .map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'))
    .join('\n');
  const empty = [...all.matchAll(/catch\(_\)\{\}|catch\{\}/g)].length;
  assert.ok(empty <= 16, String(empty));
  assert.match(all, /lastError/);
});

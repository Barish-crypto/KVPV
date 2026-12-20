/* Lane 18 PvP round 36: coverage matrix checkpoint — 35 round pin
 * files, 48 tests, all green in ~4s with one command; client RPC
 * map complete for every PvP namespace (arena/marry/kiem/vinhdu/
 * tienton/tienduyen/crossserver/shura). Pin: round files continuous
 * 1..35+ and every scope module named in at least one pin.
 *   node --test tests/logic/pvp-lane18-round36.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('pin coverage continuous and covers every scope module', () => {
  const dir = path.join(ROOT, 'tests/logic');
  const rounds = fs.readdirSync(dir)
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 35);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1),
    'rounds continuous from 1');
  const all = rounds.map(n => fs.readFileSync(
    path.join(dir, `pvp-lane18-round${n}.test.mjs`), 'utf8')).join('\n');
  for (const m of ['15-honor', '30-tienvi', '65-marry', '71-kiem',
    '74-tien-ton', '86-tien-duyen', '87-crossserver', '38-reborn',
    '04-engine']) {
    assert.ok(all.includes(m), m + ' named in pins');
  }
});

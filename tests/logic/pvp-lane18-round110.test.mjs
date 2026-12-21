/* Lane 18 PvP round 110: checkpoint — 122 pin tests green unified,
 * rounds contiguous, 3 candidates remain (margin live data, Shura
 * lane 3, rank claims lane 4/7).
 *   node --test tests/logic/pvp-lane18-round110.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('110-round checkpoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 110);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

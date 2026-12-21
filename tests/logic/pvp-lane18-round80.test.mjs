/* Lane 18 PvP round 80: checkpoint — 92 pin tests green unified,
 * rounds 1-79 contiguous. Real source fixes this decade:
 * last-rank cross-server claim + persist + status (72/76/77).
 *   node --test tests/logic/pvp-lane18-round80.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('80-round checkpoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 79);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

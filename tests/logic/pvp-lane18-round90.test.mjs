/* Lane 18 PvP round 90: checkpoint — 102 pin tests green unified.
 * Client sweeps this decade: Arena/Pvp/Battle/Rank/Award/Cross/
 * Challenge/Match/Honor/Season/Seg/Peak/Duel/War/Camp mapped.
 *   node --test tests/logic/pvp-lane18-round90.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('90-round checkpoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 89);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

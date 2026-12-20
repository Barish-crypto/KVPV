/* Lane 18 PvP round 50: checkpoint — 49 round pin files, 62 pin
 * tests green unified; open candidates only: Arena margin decay
 * (needs live data) and Tu La outside-map claim (lane 3). All
 * commits local on lane18-pvp, ready for integration, not pushed.
 *   node --test tests/logic/pvp-lane18-round50.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('50-round checkpoint continuity', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 49);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

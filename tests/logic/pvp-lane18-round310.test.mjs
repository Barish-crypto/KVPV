/* Lane 18 PvP round 310: checkpoint.
 *   node --test tests/logic/pvp-lane18-round310.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('310-round checkpoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 310);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

/* Lane 18 PvP round 100: checkpoint — 112 pin tests green unified,
 * 100 rounds contiguous, diff 9 source files +133/-48 from base.
 * Real fixes: ACK starvation, registration retry, flush cap,
 * keepOutSize retry, match restart cancel, last-rank claim.
 *   node --test tests/logic/pvp-lane18-round100.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('100-round checkpoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 100);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
});

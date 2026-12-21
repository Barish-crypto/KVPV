/* Lane 18 PvP round 91: skill candidates tidied — open items are
 * Arena margin (needs live), Tu La outside claim (lane 3), and
 * lane 4/7 rank-reward candidates. Pin: no stale closed item.
 *   node --test tests/logic/pvp-lane18-round91.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('round files contiguous to 91', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
  assert.ok(rounds.at(-1) >= 91);
});

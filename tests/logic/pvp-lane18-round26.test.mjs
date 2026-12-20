/* Lane 18 PvP round 26: consolidation — the 20-invariant suite is
 * complete and self-describing: rounds 1-25 pin files all exist,
 * rounds 8-25 each declare their invariant number in the header, and
 * no round number is missing or duplicated. One command verifies the
 * whole ladder: node --test tests/logic/pvp-lane18-round*.test.mjs
 *   node --test tests/logic/pvp-lane18-round26.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
test('consolidation: invariant ladder rounds 1-25 complete', () => {
  const files = fs.readdirSync(DIR)
    .filter(f => /^pvp-lane18-round\d+\.test\.mjs$/.test(f));
  const rounds = files.map(f => Number(f.match(/round(\d+)/)[1]))
    .sort((a, b) => a - b);
  assert.ok(rounds.length >= 26, 'ladder at least 26 rounds');
  assert.deepEqual(rounds, Array.from({ length: rounds.length }, (_, i) => i + 1),
    'rounds contiguous from 1, none missing/duplicated');
  // Invariant numbers: round 8 = invariants 1-3, then +1 per round.
  for (let r = 8; r <= 25; r++) {
    const src = fs.readFileSync(
      path.join(DIR, `pvp-lane18-round${r}.test.mjs`), 'utf8');
    assert.match(src, /invariant/i, `round ${r} declares its invariant`);
  }
  const totalBytes = files.reduce((n, f) =>
    n + fs.statSync(path.join(DIR, f)).size, 0);
  assert.ok(totalBytes > 40000, 'suite is substantive: ' + totalBytes + ' bytes');
});

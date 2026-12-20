/* Lane 18 PvP round 54: marry getFightInfo row shape — [1] power,
 * [2] tier 1-4, [3] state (0 available, 1 won); 65 picks weakest
 * opponent strictly weaker than team power.
 *   node --test tests/logic/pvp-lane18-round54.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('65 opponent row shape and weaker-only pick', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /Number\(x\[3\]\)===0&&Number\.isInteger\(x\[2\]\)/);
  assert.match(s, /teamPower>Number\(x\[1\]\)/);
  assert.match(s, /Number\(a\[1\]\)-Number\(b\[1\]\)/);
});

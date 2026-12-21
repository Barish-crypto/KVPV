/* Lane 18 PvP round 129: Tien Vi claim is red-dot 21
 * getTaskAward(id) state 1; 30 is goals only.
 *   node --test tests/logic/pvp-lane18-round129.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('tienvi claim mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/30-tienvi-goals.mjs'), 'utf8');
  assert.doesNotMatch(s, /\.getTaskAward\(/);
});

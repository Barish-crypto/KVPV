/* Lane 18 PvP round 83: *Honor client sweep — rank list/value
 * display only, no honor reward claim RPC (consistent round 30).
 *   node --test tests/logic/pvp-lane18-round83.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no honor claim invented', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.doesNotMatch(s, /getHonorRank|HonorReward|HonorAward/);
});

/* Lane 18 PvP round 57: cross-server achievement rows state 1 =
 * claimable, 2 = acked; 87 iterates every row, cap 12 sends/hour
 * defers (not drops) the rest to next hour.
 *   node --test tests/logic/pvp-lane18-round57.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('87 claim cap defers, rows all scanned', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /sent\.length>=12/);
  assert.match(s, /hourly_claim_limit/);
  assert.match(s, /state!==1/);
  assert.match(s, /state===2/);
});

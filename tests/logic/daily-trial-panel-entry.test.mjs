/* Abigail 2026-12-21 23:21: Pho Ban panel open, Thi Luyen Ngay red dot,
 * bot never entered. Entry cap was a day-long ban and scene lease from
 * ordinary jobs blocked rank-6 trial. Pin: cooldown expires, panel open
 * clears cooldown, reserve preempts ordinary lease. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const trial = fs.readFileSync(path.join(ROOT, 'esm/modules/20-daily-trial.mjs'), 'utf8');
test('trial entry cap is cooldown, panel open clears it, lease preempted', () => {
  assert.match(trial, /attempt===1\?30000:attempt===2\?120000:900000/);
  assert.match(trial, /PANEL-OPEN-CLEAR-ENTRY-COOLDOWN/);
  assert.match(trial, /phoBanPanel\(\)/);
  assert.match(trial, /Rank 6 trial preempts ordinary scene leases/);
  assert.doesNotMatch(trial, /attempt>=3\?0:/);
});

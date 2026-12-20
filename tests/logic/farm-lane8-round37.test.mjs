/* Lane 8 round 37 (2026-12-20): 3 volatility episodes force a long
 * rest; volatility recoveries counted; stableMax in diagnosis.
 *   node --test tests/logic/farm-lane8-round37.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('three volatility episodes force watchdog long rest', () => {
  assert.match(farm, /\|\|\(F\.volatileEpisodes\|\|0\)>=3;/);
});

test('volatility recoveries are counted and exposed', () => {
  assert.match(farm, /if\(F\.volatileActive\)\{F\.volatileRecoveries=/);
  assert.match(farm, /volatileRecoveries:S\.farm\.volatileRecoveries\|\|0,/);
});

test('rest diagnosis names the longest stable run', () => {
  assert.match(farm, /chuỗi ổn định dài nhất '\+F\.stableMax/);
});

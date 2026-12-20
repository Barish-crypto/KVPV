/* Lane 8 round 36 (2026-12-20): stableMax tracked; volatility
 * episodes named in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round36.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('longest stable run is tracked and exposed', () => {
  assert.match(farm, /F\.stableMax=Math\.max\(F\.stableMax\|\|0,F\.stableRuns\);/);
  assert.match(farm, /stableMax:S\.farm\.stableMax\|\|0,/);
});

test('rest diagnosis names volatility episodes', () => {
  assert.match(farm, /đã qua '\+F\.volatileEpisodes\+' đợt dao động/);
});

/* Lane 8 round 40 (2026-12-21): lane8 summary object; total rests
 * in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round40.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('lane8 summary bundles health grade ratio volatility stability', () => {
  assert.match(farm, /summary:\{health:lane8Health\(\),grade:/);
  assert.match(farm, /volatileEpisodes:S\.farm\.volatileEpisodes\|\|0,stableMax:S\.farm\.stableMax\|\|0,longRestHigh:/);
});

test('rest diagnosis names total rests', () => {
  assert.match(farm, /tổng '\+F\.rests\+' lần nghỉ/);
});

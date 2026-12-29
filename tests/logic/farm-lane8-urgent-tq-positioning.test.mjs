/* Lane 8 urgent 2026-12-23 04:13 VN: TQ #1007 distance 0, ring 305,
 * 0 cast waiting positioning. Keeper must break positioning deadlock:
 * stuck centre tap / orbit lease off-band >=5s forces radial 305 waypoint.
 *   node --test tests/logic/farm-lane8-urgent-tq-positioning.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const keeper = readFileSync(path.join(ROOT, 'esm/modules/09-range-keeper310.mjs'), 'utf8');
test('centre tap cannot lock positioning past 5s off-band', () => {
  assert.match(keeper, /if\(centreTapActive&&offBandAge<5000\)return false;/);
  assert.match(keeper, /W\.KVPV_MOVE_ATTACK\?\.endCenterTap\?\.\('09-range-keeper310'\)/);
  assert.match(keeper, /S\.positioningBreaks=\(numOf\(S\.positioningBreaks\)\|\|0\)\+1;/);
});
test('off-band age tracked through centre tap, reset on latch/band', () => {
  assert.match(keeper, /if\(ringLatched\(target,d,hold\)\)\{S\.offBandSince=0;S\.reason='ring_latched_cast';return false;\}/);
  assert.match(keeper, /if\(!S\.offBandSince\)S\.offBandSince=nowMs\(\);/);
  assert.doesNotMatch(keeper, /const offBand=!centreTapActive/);
});
test('orbit lease yields to keeper radial move after 5s off-band', () => {
  assert.match(keeper, /Date\.now\(\)-S\.offBandSince>=5000&&tryRingSelfMove\(mover,target,a,b,d,hold\)/);
});

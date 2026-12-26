/* Abigail 2026-12-26: "di chuyển 1 lần ra xa rồi cast, đừng di chuyển nhiều".
 * Move once to ring 305/310, latch standing-cast, re-move only on large
 * drift (<goal-25 or >goal+15), target/map change, stuck or death. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const keeper = read('esm/modules/09-range-keeper310.mjs');
const pacing = read('esm/modules/00-skill-pacing.mjs');
const range = read('esm/modules/08-range-evidence.mjs');
const basic = read('esm/modules/84-basic310-universal.mjs');
const scope = read('esm/modules/00-far-scope.mjs');

test('single latch source in far-scope', () => {
  assert.match(scope, /FAR_LATCH_SETTLE=10,FAR_LATCH_IN=25,FAR_LATCH_OUT=15/);
  assert.match(scope, /inLatchBand\(d,kind\)/);
});

test('keeper latches per target+map, no 250ms move poll', () => {
  assert.match(keeper, /pollMs:1000,minMoveMs:3000/);
  assert.match(keeper, /S\.ringLatchTarget!==target\|\|S\.ringLatchMap!==map/);
  assert.match(keeper, /stand_still_latched_cast/);
  assert.match(keeper, /holding_far_latched_cast/);
  assert.doesNotMatch(keeper, /pollMs:250/);
});

test('pacing orbit and 08 nudge respect latch', () => {
  assert.match(pacing, /orbit\.ringLatchKey===key/);
  assert.match(pacing, /d>=goal-25&&d<=goal\+15/);
  assert.match(pacing, /standing_latched_cast/);
  assert.match(range, /function ringLatched\(d,goal\)/);
  assert.match(range, /ST\.ringLatchTarget!==ST\.target/);
});

test('basic310 ordinary latch 285..325', () => {
  assert.match(basic, /S\.ringLatchTarget===target&&S\.ringLatchMap===curMap&&d>=285&&d<=325/);
  assert.match(basic, /Date\.now\(\)-S\.lastMoveAt>=3000/);
});

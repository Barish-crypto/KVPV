import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');

test('varieties 2 and 3 use independent parallel rate lanes with one shared budget', () => {
  assert.match(src, /const varietyLanes=\{windowStart:0,windowCount:0,lanes:\{2:0,3:0\}\};/);
  assert.match(src, /const VARIETY_LANE_MAX_PER_SEC=16,VARIETY_LANE_MIN_GAP_MS=12;/);
  assert.match(src, /if\(!varietyLaneAllow\(chosen,now\)\)continue;/);
  assert.equal((src.match(/if\(!varietyLaneAllow\(chosen,now\)\)continue;/g) || []).length, 2);
  assert.match(src, /function varietyLaneAllow\(id,now\)\{/);
  assert.match(src, /parallelLanes:\{maxPerSec:VARIETY_LANE_MAX_PER_SEC,minGapMs:VARIETY_LANE_MIN_GAP_MS,/);
  // One cast sender: the _f7t hook and guardedNative remain the single ask path.
  assert.equal((src.match(/hook\(r\.s,'_f7t'/g) || []).length, 1);

  const fnText = src.match(/function varietyLaneAllow\(id,now\)\{[\s\S]*?\n  \}/)[0];
  const varietyLanes = { windowStart: 0, windowCount: 0, lanes: { 2: 0, 3: 0 } };
  const VARIETY_LANE_MAX_PER_SEC = 16, VARIETY_LANE_MIN_GAP_MS = 12;
  const tqSkillVariety = id => id;
  const allow = new Function(
    'tqSkillVariety', 'varietyLanes', 'VARIETY_LANE_MAX_PER_SEC', 'VARIETY_LANE_MIN_GAP_MS',
    `${fnText}\nreturn varietyLaneAllow;`
  )(tqSkillVariety, varietyLanes, VARIETY_LANE_MAX_PER_SEC, VARIETY_LANE_MIN_GAP_MS);

  // Lane 2 and lane 3 advance independently; a lane-2 ask never blocks lane 3.
  assert.equal(allow(2, 1000), true);
  assert.equal(allow(3, 1001), true);
  assert.equal(allow(2, 1005), false);
  assert.equal(allow(3, 1006), false);
  assert.equal(allow(2, 1012), true);
  // Normal varieties are never charged to either lane.
  assert.equal(allow(1, 1012), true);
  assert.equal(allow(0, 1012), true);

  // Shared 1s budget across both lanes: 16 asks max, then window resets.
  const t0 = 2000;
  for (let i = 0; i < 16; i++) {
    const lane = i % 2 ? 3 : 2;
    assert.equal(allow(lane, t0 + (i >> 1) * 12), true);
  }
  assert.equal(allow(2, t0 + 120), false);
  assert.equal(allow(3, t0 + 120), false);
  assert.equal(allow(2, t0 + 1000), true);
});

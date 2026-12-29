import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('num0 call sites', () => {
  // Coordinates must use num0() (0 is a valid coordinate); the only raw
  // Number(...)||0 left is a monotonic timestamp lane default.
  const raw = src.match(/Number\([^)]*\)\|\|0/g) || [];
  assert.equal(raw.length, 1, 'only the variety lane timestamp may use Number(...)||0');
  assert.match(src, /now-\(Number\(varietyLanes\.lanes\[v\]\)\|\|0\)<VARIETY_LANE_MIN_GAP_MS/);
  assert.ok((src.match(/num0\(/g) || []).length >= 60);
});

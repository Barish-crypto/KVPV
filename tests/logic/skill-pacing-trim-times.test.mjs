import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/00-skill-pacing.mjs', import.meta.url), 'utf8');
test('cast/dodge time rings trimmed by splice, not shift', () => {
  assert.doesNotMatch(src, /(castTimes|dodgePressure\.(casts|dodges))\.shift\(\)/);
  assert.match(src, /function trimTimes\(arr,cut\)/);
});

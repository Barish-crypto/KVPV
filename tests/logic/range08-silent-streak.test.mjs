import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('silent streak tracked', () => {
  assert.match(src, /dispatch\.silentStreak=0;/);
  assert.match(src, /dispatch\.silentStreak\+\+/);
  assert.match(src, /silentStreak:dispatch\.silentStreak/);
});

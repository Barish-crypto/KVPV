import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes kind helpers', () => {
  assert.doesNotMatch(src, /FAR_RING_KINDS\.includes/);
  assert.doesNotMatch(src, /\[MODE\.BOSS_SKILL,MODE\.BOSS_SKILL_SCAN\]\.includes/);
});

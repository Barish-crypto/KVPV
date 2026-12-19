import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('blockingRedIds uses precomputed appearance illusion id set', () => {
  const s = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
  assert.match(s, /appearanceIllusionIds \?\?= new Set/);
});

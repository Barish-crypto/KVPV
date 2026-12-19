import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/00-combat-metrics.mjs', import.meta.url), 'utf8');
test('damageEvents trimmed in one splice, not per-hit shift', () => {
  assert.doesNotMatch(src, /damageEvents\.shift\(\)/);
  assert.match(src, /if\(drop\)ev\.splice\(0,drop\)/);
});

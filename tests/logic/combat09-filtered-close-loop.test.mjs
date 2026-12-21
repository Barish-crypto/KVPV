import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('filteredClose loop reuses known', () => {
  assert.match(src, /if\(strictlyRanged\)for\(const id of S\.knownSkillIds\)/);
  assert.doesNotMatch(src, /const ordered=enabledIds\.filter/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('knownSkillIds loops', () => {
  assert.doesNotMatch(src, /S\.knownSkillIds=(ids|enabledIds)\.filter/);
  assert.match(src, /for\(const id of enabledIds\)if\(hasIn\(selectionKnownSet,id\)\)/);
});

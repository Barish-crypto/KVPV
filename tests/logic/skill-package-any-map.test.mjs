import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const pkg = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
const range = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('skill package is anyMap and re-applies on map/kind change', () => {
  assert.match(pkg, /anyMap:true/);
  assert.match(pkg, /function packageScopeCheck\(\)/);
  assert.match(pkg, /applyToScope\(kind/);
});
test('local visual fallback is not tower-gated', () => {
  assert.match(range, /towerSkillVisual=!isBasic\(id\)&&candidate\(id\)/);
  assert.match(range, /towerBasicVisual=id>=8001&&id<=8013/);
  assert.doesNotMatch(range, /towerSkillVisual=inTower/);
});

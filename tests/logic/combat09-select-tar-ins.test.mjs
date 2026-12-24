import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ce = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
const kp = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('selectTar via combatIns', () => {
  assert.match(ce, /combatIns\(\)\.selectTar\(1,-1\)/);
  assert.match(kp, /combatIns\(\)\.selectTar\(1,-1\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes sceneCanHitrun helper no recurse', () => {
  assert.equal((src.match(/sceneCanHitrun\(/g) || []).length, 1);
  assert.match(src, /const gathering=\(\)=>!!W\._Ba/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('learnedBasics cached by row-id signature', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(s, /learnedBasicsCache&&sig===learnedBasicsSig/);
});
test('basicRotation uses Set membership', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(s, /const learned=new Set\(learnedBasics\(\)\)/);
});

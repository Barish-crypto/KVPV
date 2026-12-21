import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('diagnosis loops', () => {
  assert.match(src, /for\(const reason in states\)/);
  assert.match(src, /const relevant=current\?\.skills\?\?\[\],basic=\[\],th=\[\];/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('model skills concat', () => {
  assert.match(src, /model\?\.skills\)\?model\.skills:\[\]\)\.concat\(Array\.isArray\(model\?\.comSkills\)/);
});

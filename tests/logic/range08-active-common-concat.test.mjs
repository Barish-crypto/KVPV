import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('active common concat', () => {
  assert.doesNotMatch(src, /\[\.\.\.active,\.\.\.common\]/);
  assert.ok((src.match(/active\.concat\(common\)/g) || []).length + (src.match(/Array\.isArray\(active\)\?active:\[\]\)\.concat\(Array\.isArray\(common\)/g) || []).length >= 7);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
// Perf: preview runs per tick; one shared rows array, no spread per return.
test('previewNativeSelection builds rows array once', () => {
  assert.match(src, /const allRows=concatRows\(ready,common\);/);
  assert.equal((src.match(/rows:allRows/g) || []).length, 3);
  assert.doesNotMatch(src, /rows:\[\.\.\.ready,\.\.\.common\]/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/12-basic-outside.mjs', import.meta.url), 'utf8');
test('sceneType caches by map id', () => {
  assert.match(src, /let sceneTypeCacheId=null,sceneTypeCacheValue=NaN;/);
  assert.match(src, /if\(id===sceneTypeCacheId&&Number\.isFinite\(sceneTypeCacheValue\)\)return sceneTypeCacheValue;/);
});

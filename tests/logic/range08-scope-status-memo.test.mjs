import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// FAR_SCOPE.status() probed ~30x/tick; 25ms memo collapses it.
test('scopeStatus memo', () => {
  assert.match(src, /if\(scopeCache&&now-scopeCacheAt<25\)return scopeCache;/);
  assert.equal((src.match(/__getKVPV4\(\)\?\.status\?\.\(\)/g) || []).length, 1);
  assert.ok((src.match(/scopeStatus\(\)/g) || []).length >= 25);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes tqCurWare helper no recurse', () => {
  assert.equal((src.match(/tqCurWare\(/g) || []).length, 1);
  assert.match(src, /const tqCurLv=\(\)=>tqModelIns\(\)\?\.curLv;/);
});

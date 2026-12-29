import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('scanMatePick one pass, variety once per row', () => {
  const fn = src.slice(src.indexOf('function scanMatePick'), src.indexOf('function askScanMate'));
  assert.equal((fn.match(/varietySafe\(/g) || []).length, 1);
  assert.equal((fn.match(/for\(const table of/g) || []).length, 1, 'single pass over selector tables');
  assert.doesNotMatch(fn, /\[\.\.\./);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 tqModel/skillCfgIns helper', () => {
  assert.equal((src.match(/tqModel\(/g) || []).length, 7);
  assert.equal((src.match(/skillCfgIns\(/g) || []).length, 8);
});

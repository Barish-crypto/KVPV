import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 askGapCfg/hpGateOver helper', () => {
  assert.equal((src.match(/askGapCfg\(/g) || []).length, 2);
  assert.equal((src.match(/hpGateOver\(/g) || []).length, 2);
});

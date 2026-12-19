import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('status thGate scans thRejectAt once', () => {
  const block = src.slice(src.indexOf('effectiveReady'), src.indexOf('thRealDur'));
  assert.equal((block.match(/Object\.keys\(ST\.thRejectAt/g) || []).length, 1);
});

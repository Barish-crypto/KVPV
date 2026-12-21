import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('status thGate scans thRejectAt once', () => {
  const start = src.indexOf('...(()=>{const ids=[],msById={}');
  assert.ok(start > 0);
  const block = src.slice(start, src.indexOf('thRealDur', start));
  assert.equal((block.match(/for\(const id in \(ST\.thRejectAt/g) || []).length, 1);
});

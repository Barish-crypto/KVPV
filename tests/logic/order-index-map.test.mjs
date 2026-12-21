import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('ranked comparator uses orderIndex Map', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(s, /const orderIndex=orderIndexOf\(order\);/);
  assert.ok(!s.includes('order.indexOf(Number(a[0]))'));
});

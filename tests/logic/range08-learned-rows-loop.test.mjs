import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('learned rows loop', () => {
  assert.match(src, /const learned=\[\];\n    for\(const rows of \[r\.s\?\._rtt,r\.s\?\._wet\]\)/);
});

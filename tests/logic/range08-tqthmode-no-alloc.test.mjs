import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('tianQuanThMode no array alloc', () => {
  assert.doesNotMatch(src, /\['SCAN','STRICT'\]\.includes/);
  assert.match(src, /if\(ST\.mode!=='SCAN'&&ST\.mode!=='STRICT'\)return false;/);
});

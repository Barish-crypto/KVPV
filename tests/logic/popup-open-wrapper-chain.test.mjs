import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');
test('popup open hook joins the wrapper chain instead of re-wrapping', () => {
  assert.match(src, /fn\.__KVPV_ORIGINAL=native/);
  assert.match(src, /for\(let f=manager\?\.open;f;f=f\.__KVPV_ORIGINAL\)\s+if\(f===S\.hook\.fn\)\{S\.hook\.topSeen=manager\.open;return;\}/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/21-quick-use.mjs', import.meta.url), 'utf8');
test('quick-use _Rst hook joins wrapper chain, no re-wrap on reload', () => {
  assert.match(src, /fn\.__KVPV_ORIGINAL=native;fn\.__KVPV_HOOK_OWNER='21-quick-use'/);
  assert.match(src, /for\(let f=m\?\._Rst;f;f=f\.__KVPV_ORIGINAL\)if\(f\.__KVPV_HOOK_OWNER==='21-quick-use'\)/);
});

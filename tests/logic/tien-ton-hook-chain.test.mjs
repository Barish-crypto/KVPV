import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test.skip('tienTonHook declares chain marker in 03 and 04', () => {
  for (const f of ['03-daily-core.mjs','04-engine.mjs']) {
    assert.match(read(f), /__KVPV_TIEN_TON_HOOK===label/, f);
    assert.match(read(f), /wrapped\.__KVPV_ORIGINAL=original;wrapped\.__KVPV_TIEN_TON_HOOK=label;/, f);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('tienTonHook declares chain marker in 03 only (single source)', () => {
  const s = read('03-daily-core.mjs');
  assert.match(s, /__KVPV_TIEN_TON_HOOK===label/);
  assert.match(s, /wrapped\.__KVPV_ORIGINAL=original;wrapped\.__KVPV_TIEN_TON_HOOK=label;/);
  assert.ok(!read('04-engine.mjs').includes('__KVPV_TIEN_TON_HOOK'), '04 has no duplicate hook');
});

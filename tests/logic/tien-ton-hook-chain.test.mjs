import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('tienTonHook declares chain marker in 03 only (single source)', () => {
  const s = read('03-daily-core.mjs');
  assert.match(s, /__KVPV_TIEN_TON_HOOK===label/);
  assert.match(s, /wrapped\.__KVPV_ORIGINAL=original;wrapped\.__KVPV_TIEN_TON_HOOK=label;/);
  // 04-engine (the former duplicate-hook suspect) is deleted; the marker
  // must stay single-source across every remaining module.
  assert.equal(existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), false,
    '04-engine.mjs is absent');
  const dir = new URL('../../esm/modules/', import.meta.url);
  const owners = readdirSync(dir).filter(n => n.endsWith('.mjs'))
    .filter(f => readFileSync(new URL(f, dir), 'utf8').includes('__KVPV_TIEN_TON_HOOK'));
  assert.deepEqual(owners, ['03-daily-core.mjs']);
});

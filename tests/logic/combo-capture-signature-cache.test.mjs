import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('comboCaptureRows caches identical native row signatures', () => {
  assert.match(src, /let comboCaptureSig='';/);
  assert.match(src, /if\(sig===comboCaptureSig\)\{nativeOrderState\.at=Date\.now\(\);return !nativeOrderState\.fallback;\}/);
});

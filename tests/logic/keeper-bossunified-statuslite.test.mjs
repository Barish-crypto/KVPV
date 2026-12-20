import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Cheap poll surfaces for keeper + boss-unified.
test('statusLite exposed', () => {
  const b = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
  const k = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
  assert.match(b, /function statusLite\(\)\{return \{enabled:S\.enabled,mode:S\.mode/);
  assert.match(b, /status,statusLite,legacyModes/);
  assert.match(k, /function statusLite\(\)\{return \{enabled:S\.enabled,reason:S\.reason/);
  assert.match(k, /status,statusLite\}/);
});

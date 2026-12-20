import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url), 'utf8');
// Baseline: native throw must back off, not loop every 100ms tick.
test('ma-than native error sets bounded retry', () => {
  assert.doesNotMatch(src, /native_error_no_retry/);
  assert.match(src, /S\.retryAt = Date\.now\(\) \+ LOCAL_RETRY_MS;/);
  assert.match(src, /say\('native_error_retry'\)/);
});

/* Lane 20 safety round 182 (2026-12-21): trace wardship keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wardship keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wardship: 'wardship-secret', thanedom: 'thanedom-secret', note: 'ok' }));
  assert.ok(!s.includes('wardship-secret'), s);
  assert.ok(!s.includes('thanedom-secret'), s);
});

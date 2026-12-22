/* Lane 20 safety round 332 (2026-12-22): trace namansiliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops namansiliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ namansiliteBalance: 'namansilite-secret', lithositeBalance: 'lithosite-secret', note: 'ok' }));
  assert.ok(!s.includes('namansilite-secret'), s);
  assert.ok(!s.includes('lithosite-secret'), s);
});

/* Lane 20 safety round 238 (2026-12-21): trace topazoliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops topazoliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ topazoliteBalance: 'topazolite-secret', pycniteBalance: 'pycnite-secret', note: 'ok' }));
  assert.ok(!s.includes('topazolite-secret'), s);
  assert.ok(!s.includes('pycnite-secret'), s);
});

/* Lane 20 safety round 284 (2026-12-22): trace hedenbergiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops hedenbergiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hedenbergiteBalance: 'hedenbergite-secret', enstatiteBalance: 'enstatite-secret', note: 'ok' }));
  assert.ok(!s.includes('hedenbergite-secret'), s);
  assert.ok(!s.includes('enstatite-secret'), s);
});

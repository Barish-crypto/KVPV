/* Lane 20 safety round 286 (2026-12-22): trace ferrosiliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops ferrosiliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ ferrosiliteBalance: 'ferrosilite-secret', hyperstheneBalance: 'hypersthene-secret', note: 'ok' }));
  assert.ok(!s.includes('ferrosilite-secret'), s);
  assert.ok(!s.includes('hypersthene-secret'), s);
});

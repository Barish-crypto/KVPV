/* Lane 20 safety round 326 (2026-12-22): trace tiroditeBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops tiroditeBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ tiroditeBalance: 'tirodite-secret', dannemoriteBalance: 'dannemorite-secret', note: 'ok' }));
  assert.ok(!s.includes('tirodite-secret'), s);
  assert.ok(!s.includes('dannemorite-secret'), s);
});

/* Lane 20 safety round 334 (2026-12-22): trace holmquistiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops holmquistiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ holmquistiteBalance: 'holmquistite-secret', pedriziteBalance: 'pedrizite-secret', note: 'ok' }));
  assert.ok(!s.includes('holmquistite-secret'), s);
  assert.ok(!s.includes('pedrizite-secret'), s);
});

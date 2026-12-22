/* Lane 20 safety round 338 (2026-12-22): trace eckermanniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops eckermanniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ eckermanniteBalance: 'eckermannite-secret', ferroeckermanniteBalance: 'ferroeckermannite-secret', note: 'ok' }));
  assert.ok(!s.includes('eckermannite-secret'), s);
  assert.ok(!s.includes('ferroeckermannite-secret'), s);
});

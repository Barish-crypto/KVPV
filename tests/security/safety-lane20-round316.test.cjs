/* Lane 20 safety round 316 (2026-12-22): trace leakeiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops leakeiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ leakeiteBalance: 'leakeite-secret', nyboiteBalance: 'nyboite-secret', note: 'ok' }));
  assert.ok(!s.includes('leakeite-secret'), s);
  assert.ok(!s.includes('nyboite-secret'), s);
});

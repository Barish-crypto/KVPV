/* Lane 20 safety round 318 (2026-12-22): trace obertiiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops obertiiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ obertiiteBalance: 'obertiite-secret', ungarettiiteBalance: 'ungarettiite-secret', note: 'ok' }));
  assert.ok(!s.includes('obertiite-secret'), s);
  assert.ok(!s.includes('ungarettiite-secret'), s);
});

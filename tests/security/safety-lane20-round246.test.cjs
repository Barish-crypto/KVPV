/* Lane 20 safety round 246 (2026-12-22): trace seifertiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops seifertiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ seifertiteBalance: 'seifertite-secret', moganiteBalance: 'moganite-secret', note: 'ok' }));
  assert.ok(!s.includes('seifertite-secret'), s);
  assert.ok(!s.includes('moganite-secret'), s);
});

/* Lane 20 safety round 302 (2026-12-22): trace winchiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops winchiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ winchiteBalance: 'winchite-secret', crossiteBalance: 'crossite-secret', note: 'ok' }));
  assert.ok(!s.includes('winchite-secret'), s);
  assert.ok(!s.includes('crossite-secret'), s);
});

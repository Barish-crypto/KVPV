/* Lane 20 safety round 396 (2026-12-22): trace cowlesiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesiteBalance: 'cowlesite-secret', levyneBalance: 'levyne-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite-secret'), s);
  assert.ok(!s.includes('levyne-secret'), s);
});

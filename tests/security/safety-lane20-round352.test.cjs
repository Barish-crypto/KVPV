/* Lane 20 safety round 352 (2026-12-22): trace bustamiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bustamiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bustamiteBalance: 'bustamite-secret', rhodoniteBalance: 'rhodonite-secret', note: 'ok' }));
  assert.ok(!s.includes('bustamite-secret'), s);
  assert.ok(!s.includes('rhodonite-secret'), s);
});

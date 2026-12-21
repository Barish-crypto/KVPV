/* Lane 20 safety round 232 (2026-12-21): trace kyaniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops kyaniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ kyaniteBalance: 'kyanite-secret', distheneBalance: 'disthene-secret', note: 'ok' }));
  assert.ok(!s.includes('kyanite-secret'), s);
  assert.ok(!s.includes('disthene-secret'), s);
});

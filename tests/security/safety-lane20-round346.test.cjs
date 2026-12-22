/* Lane 20 safety round 346 (2026-12-22): trace aenigmatiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops aenigmatiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ aenigmatiteBalance: 'aenigmatite-secret', rhoniteBalance: 'rhonite-secret', note: 'ok' }));
  assert.ok(!s.includes('aenigmatite-secret'), s);
  assert.ok(!s.includes('rhonite-secret'), s);
});

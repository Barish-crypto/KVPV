/* Lane 20 safety round 226 (2026-12-21): trace morganiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops morganiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ morganiteBalance: 'morganite-secret', kunziteBalance: 'kunzite-secret', note: 'ok' }));
  assert.ok(!s.includes('morganite-secret'), s);
  assert.ok(!s.includes('kunzite-secret'), s);
});

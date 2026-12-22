/* Lane 20 safety round 358 (2026-12-22): trace tinzeniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops tinzeniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ tinzeniteBalance: 'tinzenite-secret', axiniteBalance: 'axinite-secret', note: 'ok' }));
  assert.ok(!s.includes('tinzenite-secret'), s);
  assert.ok(!s.includes('axinite-secret'), s);
});

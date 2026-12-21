/* Lane 20 safety round 236 (2026-12-21): trace stauroliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops stauroliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ stauroliteBalance: 'staurolite-secret', fairyCrossBalance: 'fairycross-secret', note: 'ok' }));
  assert.ok(!s.includes('staurolite-secret'), s);
  assert.ok(!s.includes('fairycross-secret'), s);
});

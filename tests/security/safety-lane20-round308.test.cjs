/* Lane 20 safety round 308 (2026-12-22): trace pargasiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops pargasiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ pargasiteBalance: 'pargasite-secret', hastingsiteBalance: 'hastingsite-secret', note: 'ok' }));
  assert.ok(!s.includes('pargasite-secret'), s);
  assert.ok(!s.includes('hastingsite-secret'), s);
});

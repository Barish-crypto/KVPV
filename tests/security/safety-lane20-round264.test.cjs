/* Lane 20 safety round 264 (2026-12-22): trace euclaseBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops euclaseBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ euclaseBalance: 'euclase-secret', apatiteBalance: 'apatite-secret', note: 'ok' }));
  assert.ok(!s.includes('euclase-secret'), s);
  assert.ok(!s.includes('apatite-secret'), s);
});

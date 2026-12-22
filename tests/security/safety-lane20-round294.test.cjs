/* Lane 20 safety round 294 (2026-12-22): trace tremoliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops tremoliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ tremoliteBalance: 'tremolite-secret', actinoliteBalance: 'actinolite-secret', note: 'ok' }));
  assert.ok(!s.includes('tremolite-secret'), s);
  assert.ok(!s.includes('actinolite-secret'), s);
});

/* Lane 20 safety round 376 (2026-12-22): trace analcimeBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops analcimeBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ analcimeBalance: 'analcime-secret', polluciteBalance: 'pollucite-secret', note: 'ok' }));
  assert.ok(!s.includes('analcime-secret'), s);
  assert.ok(!s.includes('pollucite-secret'), s);
});

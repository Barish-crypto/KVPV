/* Lane 20 safety round 306 (2026-12-22): trace anthophylliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops anthophylliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ anthophylliteBalance: 'anthophyllite-secret', gedriteBalance: 'gedrite-secret', note: 'ok' }));
  assert.ok(!s.includes('anthophyllite-secret'), s);
  assert.ok(!s.includes('gedrite-secret'), s);
});

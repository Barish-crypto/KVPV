/* Lane 20 safety round 348 (2026-12-22): trace wilkinsoniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wilkinsoniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wilkinsoniteBalance: 'wilkinsonite-secret', seranditeBalance: 'serandite-secret', note: 'ok' }));
  assert.ok(!s.includes('wilkinsonite-secret'), s);
  assert.ok(!s.includes('serandite-secret'), s);
});

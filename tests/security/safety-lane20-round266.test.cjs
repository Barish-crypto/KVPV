/* Lane 20 safety round 266 (2026-12-22): trace fluoriteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops fluoriteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ fluoriteBalance: 'fluorite-secret', calciteBalance: 'calcite-secret', note: 'ok' }));
  assert.ok(!s.includes('fluorite-secret'), s);
  assert.ok(!s.includes('calcite-secret'), s);
});

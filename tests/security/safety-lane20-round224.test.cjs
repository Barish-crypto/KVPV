/* Lane 20 safety round 224 (2026-12-21): trace alexandriteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops alexandriteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ alexandriteBalance: 'alexandrite-secret', tanzaniteBalance: 'tanzanite-secret', note: 'ok' }));
  assert.ok(!s.includes('alexandrite-secret'), s);
  assert.ok(!s.includes('tanzanite-secret'), s);
});

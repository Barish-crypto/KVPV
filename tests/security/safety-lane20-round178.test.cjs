/* Lane 20 safety round 178 (2026-12-21): trace franchise keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops franchise keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ franchise: 'franchise-secret', manor: 'manor-secret', note: 'ok' }));
  assert.ok(!s.includes('franchise-secret'), s);
  assert.ok(!s.includes('manor-secret'), s);
});

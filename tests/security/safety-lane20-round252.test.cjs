/* Lane 20 safety round 252 (2026-12-22): trace heliotropeBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops heliotropeBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ heliotropeBalance: 'heliotrope-secret', plasmaBalance: 'plasma-secret', note: 'ok' }));
  assert.ok(!s.includes('heliotrope-secret'), s);
  assert.ok(!s.includes('plasma-secret'), s);
});

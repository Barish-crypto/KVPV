/* Lane 20 safety round 384 (2026-12-22): trace epistilbiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epistilbiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epistilbiteBalance: 'epistilbite-secret', ferrieriteBalance: 'ferrierite-secret', note: 'ok' }));
  assert.ok(!s.includes('epistilbite-secret'), s);
  assert.ok(!s.includes('ferrierite-secret'), s);
});

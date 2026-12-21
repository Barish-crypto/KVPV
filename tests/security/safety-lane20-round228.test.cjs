/* Lane 20 safety round 228 (2026-12-21): trace hiddeniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops hiddeniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hiddeniteBalance: 'hiddenite-secret', spodumeneBalance: 'spodumene-secret', note: 'ok' }));
  assert.ok(!s.includes('hiddenite-secret'), s);
  assert.ok(!s.includes('spodumene-secret'), s);
});

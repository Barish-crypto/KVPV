/* Lane 20 safety round 344 (2026-12-22): trace barroisiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barroisiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barroisiteBalance: 'barroisite-secret', ferrobarroisiteBalance: 'ferrobarroisite-secret', note: 'ok' }));
  assert.ok(!s.includes('barroisite-secret'), s);
  assert.ok(!s.includes('ferrobarroisite-secret'), s);
});

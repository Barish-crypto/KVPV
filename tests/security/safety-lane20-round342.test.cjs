/* Lane 20 safety round 342 (2026-12-22): trace maggaphoriteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maggaphoriteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maggaphoriteBalance: 'maggaphorite-secret', ferromaggaphoriteBalance: 'ferromaggaphorite-secret', note: 'ok' }));
  assert.ok(!s.includes('maggaphorite-secret'), s);
  assert.ok(!s.includes('ferromaggaphorite-secret'), s);
});

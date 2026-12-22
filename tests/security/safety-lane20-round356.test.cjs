/* Lane 20 safety round 356 (2026-12-22): trace inesiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops inesiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ inesiteBalance: 'inesite-secret', manganaxiniteBalance: 'manganaxinite-secret', note: 'ok' }));
  assert.ok(!s.includes('inesite-secret'), s);
  assert.ok(!s.includes('manganaxinite-secret'), s);
});

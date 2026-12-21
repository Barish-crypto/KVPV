/* Lane 20 safety round 242 (2026-12-21): trace cristobaliteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cristobaliteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cristobaliteBalance: 'cristobalite-secret', tridymiteBalance: 'tridymite-secret', note: 'ok' }));
  assert.ok(!s.includes('cristobalite-secret'), s);
  assert.ok(!s.includes('tridymite-secret'), s);
});

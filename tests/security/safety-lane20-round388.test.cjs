/* Lane 20 safety round 388 (2026-12-22): trace mordeniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops mordeniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ mordeniteBalance: 'mordenite-secret', laumontiteBalance: 'laumontite-secret', note: 'ok' }));
  assert.ok(!s.includes('mordenite-secret'), s);
  assert.ok(!s.includes('laumontite-secret'), s);
});

/* Lane 20 safety round 222 (2026-12-21): trace sunstoneBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops sunstoneBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ sunstoneBalance: 'sunstone-secret', labradoriteBalance: 'labradorite-secret', note: 'ok' }));
  assert.ok(!s.includes('sunstone-secret'), s);
  assert.ok(!s.includes('labradorite-secret'), s);
});

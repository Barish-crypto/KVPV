/* Lane 20 safety round 282 (2026-12-22): trace augiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops augiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ augiteBalance: 'augite-secret', diopsideBalance: 'diopside-secret', note: 'ok' }));
  assert.ok(!s.includes('augite-secret'), s);
  assert.ok(!s.includes('diopside-secret'), s);
});

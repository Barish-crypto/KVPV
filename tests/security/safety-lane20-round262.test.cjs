/* Lane 20 safety round 262 (2026-12-22): trace danburiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops danburiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ danburiteBalance: 'danburite-secret', phenakiteBalance: 'phenakite-secret', note: 'ok' }));
  assert.ok(!s.includes('danburite-secret'), s);
  assert.ok(!s.includes('phenakite-secret'), s);
});

/* Lane 20 safety round 234 (2026-12-21): trace andalusiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops andalusiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ andalusiteBalance: 'andalusite-secret', sillimaniteBalance: 'sillimanite-secret', note: 'ok' }));
  assert.ok(!s.includes('andalusite-secret'), s);
  assert.ok(!s.includes('sillimanite-secret'), s);
});

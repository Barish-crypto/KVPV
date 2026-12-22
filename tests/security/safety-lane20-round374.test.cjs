/* Lane 20 safety round 374 (2026-12-22): trace edingtoniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops edingtoniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ edingtoniteBalance: 'edingtonite-secret', gonnarditeBalance: 'gonnardite-secret', note: 'ok' }));
  assert.ok(!s.includes('edingtonite-secret'), s);
  assert.ok(!s.includes('gonnardite-secret'), s);
});

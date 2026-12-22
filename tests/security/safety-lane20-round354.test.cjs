/* Lane 20 safety round 354 (2026-12-22): trace pyroxmangiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops pyroxmangiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ pyroxmangiteBalance: 'pyroxmangite-secret', babingtoniteBalance: 'babingtonite-secret', note: 'ok' }));
  assert.ok(!s.includes('pyroxmangite-secret'), s);
  assert.ok(!s.includes('babingtonite-secret'), s);
});

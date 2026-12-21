/* Lane 20 safety round 272 (2026-12-22): trace micaBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops micaBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ micaBalance: 'mica-secret', muscoviteBalance: 'muscovite-secret', note: 'ok' }));
  assert.ok(!s.includes('mica-secret'), s);
  assert.ok(!s.includes('muscovite-secret'), s);
});

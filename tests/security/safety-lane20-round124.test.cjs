/* Lane 20 safety round 124 (2026-12-21): trace height keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops height keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ height: 'height-secret', bodyweight: 'bodyweight-secret', note: 'ok' }));
  assert.ok(!s.includes('height-secret'), s);
  assert.ok(!s.includes('bodyweight-secret'), s);
});

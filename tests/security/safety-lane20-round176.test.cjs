/* Lane 20 safety round 176 (2026-12-21): trace tithing keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops tithing keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ tithing: 'tithing-secret', liberty: 'liberty-secret', note: 'ok' }));
  assert.ok(!s.includes('tithing-secret'), s);
  assert.ok(!s.includes('liberty-secret'), s);
});

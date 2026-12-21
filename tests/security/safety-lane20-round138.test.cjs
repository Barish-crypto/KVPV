/* Lane 20 safety round 138 (2026-12-21): trace city keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops city keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ city: 'city-secret', province: 'province-secret', note: 'ok' }));
  assert.ok(!s.includes('city-secret'), s);
  assert.ok(!s.includes('province-secret'), s);
});

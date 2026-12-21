/* Lane 20 safety round 136 (2026-12-21): trace zipcode keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops zipcode keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ zipcode: 'zipcode-secret', postal: 'postal-secret', note: 'ok' }));
  assert.ok(!s.includes('zipcode-secret'), s);
  assert.ok(!s.includes('postal-secret'), s);
});

/* Lane 20 safety round 158 (2026-12-21): trace municipality keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops municipality keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ municipality: 'municipality-secret', locality: 'locality-secret', note: 'ok' }));
  assert.ok(!s.includes('municipality-secret'), s);
  assert.ok(!s.includes('locality-secret'), s);
});

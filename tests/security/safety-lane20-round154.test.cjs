/* Lane 20 safety round 154 (2026-12-21): trace precinct keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops precinct keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ precinct: 'precinct-secret', canton: 'canton-secret', note: 'ok' }));
  assert.ok(!s.includes('precinct-secret'), s);
  assert.ok(!s.includes('canton-secret'), s);
});

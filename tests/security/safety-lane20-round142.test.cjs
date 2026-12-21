/* Lane 20 safety round 142 (2026-12-21): trace street keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops street keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ street: 'street-secret', commune: 'commune-secret', note: 'ok' }));
  assert.ok(!s.includes('street-secret'), s);
  assert.ok(!s.includes('commune-secret'), s);
});

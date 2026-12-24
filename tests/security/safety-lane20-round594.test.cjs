/* Lane 20 safety round 594 (2026-12-24): trace levyne23Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne23Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne23Balance: 'levyne23-secret', epidesmine23Balance: 'epidesmine23-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne23-secret'), s);
  assert.ok(!s.includes('epidesmine23-secret'), s);
});

/* Lane 20 safety round 414 (2026-12-22): trace levyne3Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne3Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne3Balance: 'levyne3-secret', epidesmine3Balance: 'epidesmine3-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne3-secret'), s);
  assert.ok(!s.includes('epidesmine3-secret'), s);
});

/* Lane 20 safety round 576 (2026-12-24): trace levyne21Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne21Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne21Balance: 'levyne21-secret', epidesmine21Balance: 'epidesmine21-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne21-secret'), s);
  assert.ok(!s.includes('epidesmine21-secret'), s);
});

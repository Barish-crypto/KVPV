/* Lane 20 safety round 558 (2026-12-24): trace levyne19Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne19Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne19Balance: 'levyne19-secret', epidesmine19Balance: 'epidesmine19-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne19-secret'), s);
  assert.ok(!s.includes('epidesmine19-secret'), s);
});

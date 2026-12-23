/* Lane 20 safety round 522 (2026-12-23): trace levyne15Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne15Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne15Balance: 'levyne15-secret', epidesmine15Balance: 'epidesmine15-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne15-secret'), s);
  assert.ok(!s.includes('epidesmine15-secret'), s);
});

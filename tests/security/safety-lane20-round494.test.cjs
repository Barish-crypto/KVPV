/* Lane 20 safety round 494 (2026-12-23): trace cowlesite12Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite12Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite12Balance: 'cowlesite12-secret', levyne12Balance: 'levyne12-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite12-secret'), s);
  assert.ok(!s.includes('levyne12-secret'), s);
});

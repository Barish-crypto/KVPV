/* Lane 20 safety round 476 (2026-12-23): trace cowlesite10Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite10Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite10Balance: 'cowlesite10-secret', levyne10Balance: 'levyne10-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite10-secret'), s);
  assert.ok(!s.includes('levyne10-secret'), s);
});

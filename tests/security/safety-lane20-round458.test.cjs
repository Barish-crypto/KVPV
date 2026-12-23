/* Lane 20 safety round 458 (2026-12-23): trace cowlesite8Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite8Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite8Balance: 'cowlesite8-secret', levyne8Balance: 'levyne8-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite8-secret'), s);
  assert.ok(!s.includes('levyne8-secret'), s);
});

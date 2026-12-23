/* Lane 20 safety round 512 (2026-12-23): trace cowlesite14Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite14Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite14Balance: 'cowlesite14-secret', levyne14Balance: 'levyne14-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite14-secret'), s);
  assert.ok(!s.includes('levyne14-secret'), s);
});

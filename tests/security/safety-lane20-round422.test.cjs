/* Lane 20 safety round 422 (2026-12-22): trace cowlesite4Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite4Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite4Balance: 'cowlesite4-secret', levyne4Balance: 'levyne4-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite4-secret'), s);
  assert.ok(!s.includes('levyne4-secret'), s);
});

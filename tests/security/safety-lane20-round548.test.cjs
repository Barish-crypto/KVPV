/* Lane 20 safety round 548 (2026-12-24): trace cowlesite18Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite18Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite18Balance: 'cowlesite18-secret', levyne18Balance: 'levyne18-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite18-secret'), s);
  assert.ok(!s.includes('levyne18-secret'), s);
});

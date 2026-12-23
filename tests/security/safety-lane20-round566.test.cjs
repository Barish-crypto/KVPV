/* Lane 20 safety round 566 (2026-12-24): trace cowlesite20Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite20Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite20Balance: 'cowlesite20-secret', levyne20Balance: 'levyne20-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite20-secret'), s);
  assert.ok(!s.includes('levyne20-secret'), s);
});

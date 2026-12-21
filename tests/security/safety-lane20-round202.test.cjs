/* Lane 20 safety round 202 (2026-12-21): trace coinBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops coinBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ coinBalance: 'coin-secret', cashBalance: 'cash-secret', note: 'ok' }));
  assert.ok(!s.includes('coin-secret'), s);
  assert.ok(!s.includes('cash-secret'), s);
});

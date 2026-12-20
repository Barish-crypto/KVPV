/* Lane 20 safety round 76 (2026-12-20): trace card keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops card keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ creditCard: 'card-secret', cvv: 'cvv-secret', note: 'ok' }));
  assert.ok(!s.includes('card-secret'), s);
  assert.ok(!s.includes('cvv-secret'), s);
});

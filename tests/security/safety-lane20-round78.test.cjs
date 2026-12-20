/* Lane 20 safety round 78 (2026-12-20): trace pin keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops pin keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ pin: 'pin-secret', pinCode: 'pincode-secret', note: 'ok' }));
  assert.ok(!s.includes('pin-secret'), s);
  assert.ok(!s.includes('pincode-secret'), s);
});

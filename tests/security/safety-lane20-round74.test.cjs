/* Lane 20 safety round 74 (2026-12-20): trace wallet keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops wallet keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wallet: 'wallet-secret', bank: 'bank-secret', note: 'ok' }));
  assert.ok(!s.includes('wallet-secret'), s);
  assert.ok(!s.includes('bank-secret'), s);
});

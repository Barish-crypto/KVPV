/* Lane 20 safety round 61 (2026-12-20): trace address keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops address keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ address: 'Secret Street', ipAddress: '1.2.3.4', note: 'ok' }));
  assert.ok(!s.includes('Secret Street'), s);
});

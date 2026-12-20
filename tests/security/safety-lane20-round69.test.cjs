/* Lane 20 safety round 69 (2026-12-20): trace geo keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops geo keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ latitude: '10.123456', longitude: '106.123456', note: 'ok' }));
  assert.ok(!s.includes('10.123456'), s);
  assert.ok(!s.includes('106.123456'), s);
});

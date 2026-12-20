/* Lane 20 safety round 67 (2026-12-20): trace ip keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops ip keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ ip: '10.0.0.9', mac: 'AA:BB:CC:DD', note: 'ok' }));
  assert.ok(!s.includes('10.0.0.9'), s);
  assert.ok(!s.includes('AA:BB:CC:DD'), s);
});

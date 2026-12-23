/* Lane 20 safety round 544 (2026-12-23): trace barrerite18Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite18Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite18Balance: 'barrerite18-secret', dachiardite18Balance: 'dachiardite18-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite18-secret'), s);
  assert.ok(!s.includes('dachiardite18-secret'), s);
});

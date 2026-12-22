/* Lane 20 safety round 436 (2026-12-23): trace barrerite6Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite6Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite6Balance: 'barrerite6-secret', dachiardite6Balance: 'dachiardite6-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite6-secret'), s);
  assert.ok(!s.includes('dachiardite6-secret'), s);
});

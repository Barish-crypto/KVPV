/* Lane 20 safety round 454 (2026-12-23): trace barrerite8Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite8Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite8Balance: 'barrerite8-secret', dachiardite8Balance: 'dachiardite8-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite8-secret'), s);
  assert.ok(!s.includes('dachiardite8-secret'), s);
});

/* Lane 20 safety round 526 (2026-12-23): trace barrerite16Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite16Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite16Balance: 'barrerite16-secret', dachiardite16Balance: 'dachiardite16-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite16-secret'), s);
  assert.ok(!s.includes('dachiardite16-secret'), s);
});

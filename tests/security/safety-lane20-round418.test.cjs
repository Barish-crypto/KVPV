/* Lane 20 safety round 418 (2026-12-22): trace barrerite4Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite4Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite4Balance: 'barrerite4-secret', dachiardite4Balance: 'dachiardite4-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite4-secret'), s);
  assert.ok(!s.includes('dachiardite4-secret'), s);
});

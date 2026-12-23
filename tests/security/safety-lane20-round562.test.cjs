/* Lane 20 safety round 562 (2026-12-24): trace barrerite20Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite20Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite20Balance: 'barrerite20-secret', dachiardite20Balance: 'dachiardite20-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite20-secret'), s);
  assert.ok(!s.includes('dachiardite20-secret'), s);
});

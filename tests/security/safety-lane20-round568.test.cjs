/* Lane 20 safety round 568 (2026-12-24): trace epidesmine20Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine20Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine20Balance: 'epidesmine20-secret', wairakite20Balance: 'wairakite20-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine20-secret'), s);
  assert.ok(!s.includes('wairakite20-secret'), s);
});

/* Lane 20 safety round 424 (2026-12-23): trace epidesmine4Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine4Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine4Balance: 'epidesmine4-secret', wairakite4Balance: 'wairakite4-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine4-secret'), s);
  assert.ok(!s.includes('wairakite4-secret'), s);
});

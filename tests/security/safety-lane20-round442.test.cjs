/* Lane 20 safety round 442 (2026-12-23): trace epidesmine6Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine6Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine6Balance: 'epidesmine6-secret', wairakite6Balance: 'wairakite6-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine6-secret'), s);
  assert.ok(!s.includes('wairakite6-secret'), s);
});

/* Lane 20 safety round 532 (2026-12-23): trace epidesmine16Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine16Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine16Balance: 'epidesmine16-secret', wairakite16Balance: 'wairakite16-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine16-secret'), s);
  assert.ok(!s.includes('wairakite16-secret'), s);
});

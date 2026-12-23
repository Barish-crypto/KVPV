/* Lane 20 safety round 496 (2026-12-23): trace epidesmine12Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine12Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine12Balance: 'epidesmine12-secret', wairakite12Balance: 'wairakite12-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine12-secret'), s);
  assert.ok(!s.includes('wairakite12-secret'), s);
});

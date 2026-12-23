/* Lane 20 safety round 478 (2026-12-23): trace epidesmine10Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine10Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine10Balance: 'epidesmine10-secret', wairakite10Balance: 'wairakite10-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine10-secret'), s);
  assert.ok(!s.includes('wairakite10-secret'), s);
});

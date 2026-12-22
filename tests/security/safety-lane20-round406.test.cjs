/* Lane 20 safety round 406 (2026-12-22): trace epidesmine2Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine2Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine2Balance: 'epidesmine2-secret', wairakite2Balance: 'wairakite2-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine2-secret'), s);
  assert.ok(!s.includes('wairakite2-secret'), s);
});

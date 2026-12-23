/* Lane 20 safety round 504 (2026-12-23): trace levyne13Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne13Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne13Balance: 'levyne13-secret', epidesmine13Balance: 'epidesmine13-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne13-secret'), s);
  assert.ok(!s.includes('epidesmine13-secret'), s);
});

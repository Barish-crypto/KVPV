/* Lane 20 safety round 432 (2026-12-23): trace levyne5Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne5Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne5Balance: 'levyne5-secret', epidesmine5Balance: 'epidesmine5-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne5-secret'), s);
  assert.ok(!s.includes('epidesmine5-secret'), s);
});

/* Lane 20 safety round 468 (2026-12-23): trace levyne9Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops levyne9Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne9Balance: 'levyne9-secret', epidesmine9Balance: 'epidesmine9-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne9-secret'), s);
  assert.ok(!s.includes('epidesmine9-secret'), s);
});

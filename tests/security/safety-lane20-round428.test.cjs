/* Lane 20 safety round 428 (2026-12-23): trace dachiardite5Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite5Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite5Balance: 'dachiardite5-secret', maricopaite5Balance: 'maricopaite5-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite5-secret'), s);
  assert.ok(!s.includes('maricopaite5-secret'), s);
});

/* Lane 20 safety round 482 (2026-12-23): trace dachiardite11Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite11Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite11Balance: 'dachiardite11-secret', maricopaite11Balance: 'maricopaite11-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite11-secret'), s);
  assert.ok(!s.includes('maricopaite11-secret'), s);
});

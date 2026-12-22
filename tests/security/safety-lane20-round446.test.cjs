/* Lane 20 safety round 446 (2026-12-23): trace dachiardite7Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite7Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite7Balance: 'dachiardite7-secret', maricopaite7Balance: 'maricopaite7-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite7-secret'), s);
  assert.ok(!s.includes('maricopaite7-secret'), s);
});

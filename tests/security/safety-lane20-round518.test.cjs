/* Lane 20 safety round 518 (2026-12-23): trace dachiardite15Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite15Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite15Balance: 'dachiardite15-secret', maricopaite15Balance: 'maricopaite15-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite15-secret'), s);
  assert.ok(!s.includes('maricopaite15-secret'), s);
});

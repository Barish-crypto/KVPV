/* Lane 20 safety round 392 (2026-12-22): trace scolecite2Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops scolecite2Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiarditeBalance: 'dachiardite-secret', maricopaiteBalance: 'maricopaite-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite-secret'), s);
  assert.ok(!s.includes('maricopaite-secret'), s);
});

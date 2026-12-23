/* Lane 20 safety round 554 (2026-12-24): trace dachiardite19Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite19Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite19Balance: 'dachiardite19-secret', maricopaite19Balance: 'maricopaite19-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite19-secret'), s);
  assert.ok(!s.includes('maricopaite19-secret'), s);
});

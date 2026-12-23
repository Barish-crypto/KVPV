/* Lane 20 safety round 464 (2026-12-23): trace dachiardite9Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite9Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite9Balance: 'dachiardite9-secret', maricopaite9Balance: 'maricopaite9-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite9-secret'), s);
  assert.ok(!s.includes('maricopaite9-secret'), s);
});

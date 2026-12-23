/* Lane 20 safety round 536 (2026-12-23): trace dachiardite17Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite17Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite17Balance: 'dachiardite17-secret', maricopaite17Balance: 'maricopaite17-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite17-secret'), s);
  assert.ok(!s.includes('maricopaite17-secret'), s);
});

/* Lane 20 safety round 572 (2026-12-24): trace dachiardite21Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops dachiardite21Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite21Balance: 'dachiardite21-secret', maricopaite21Balance: 'maricopaite21-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite21-secret'), s);
  assert.ok(!s.includes('maricopaite21-secret'), s);
});

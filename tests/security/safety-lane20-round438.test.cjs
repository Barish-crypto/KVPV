/* Lane 20 safety round 438 (2026-12-23): trace maricopaite6Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite6Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite6Balance: 'maricopaite6-secret', bikitaite6Balance: 'bikitaite6-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite6-secret'), s);
  assert.ok(!s.includes('bikitaite6-secret'), s);
});

/* Lane 20 safety round 456 (2026-12-23): trace maricopaite8Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite8Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite8Balance: 'maricopaite8-secret', bikitaite8Balance: 'bikitaite8-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite8-secret'), s);
  assert.ok(!s.includes('bikitaite8-secret'), s);
});

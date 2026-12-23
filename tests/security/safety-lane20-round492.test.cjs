/* Lane 20 safety round 492 (2026-12-23): trace maricopaite12Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite12Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite12Balance: 'maricopaite12-secret', bikitaite12Balance: 'bikitaite12-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite12-secret'), s);
  assert.ok(!s.includes('bikitaite12-secret'), s);
});
